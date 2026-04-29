# Kubernetes Delivery Platform

A production-style Node.js/Express application deployed on Kubernetes using Deployments, Services, Ingress, ConfigMaps, health probes, and Helm packaging. Runs locally on minikube demonstrating full container orchestration and lifecycle management.

**Portfolio:** [doraejangue.com/projects/kubernetes-platform](https://doraejangue.com/projects/kubernetes-platform)

---

## Architecture

```
User → Ingress (NGINX) → Service (ClusterIP) → Pod 1 ┐
                                                       ├─ Deployment (2 replicas)
                                              → Pod 2 ┘
                                                ↑
                                         ConfigMap (env vars)
                                                ↑
                              GitHub Actions → Docker build → Registry → helm upgrade
```

---

## Repository structure

```
kubernetes-delivery-platform/
├── app/
│   ├── server.js          ← Node.js/Express app with /ready, /live, /health endpoints
│   ├── package.json
│   └── Dockerfile         ← Multi-stage, non-root user, built-in HEALTHCHECK
├── k8s/
│   ├── deployment.yaml    ← 2 replicas, rolling update, readiness + liveness + startup probes
│   ├── service.yaml       ← ClusterIP Service
│   ├── ingress.yaml       ← NGINX Ingress with host routing
│   └── configmap.yaml     ← Environment variables
├── helm/
│   └── kubernetes-app/
│       ├── Chart.yaml
│       ├── values.yaml    ← All configurable values in one place
│       └── templates/     ← Helm-templated versions of k8s/ manifests
├── IMPLEMENTATION.md      ← Step-by-step setup guide
└── README.md
```

---

## Key design decisions

### Three separate health probe endpoints

```
/ready  → Readiness probe  (is the app ready to receive traffic?)
/live   → Liveness probe   (is the app alive and not deadlocked?)
/health → General summary  (memory, uptime, full status)
```

Using the same endpoint for both readiness and liveness is a common mistake. A slow-starting app should fail readiness (removed from load balancer) — not liveness (restarted). Separate endpoints give Kubernetes precise control over each decision.

### Startup probe disables liveness during startup

```yaml
startupProbe:
  failureThreshold: 6
  periodSeconds: 10
  # Allows up to 60s to start before liveness fires
```

Without a startup probe, a liveness probe that fires too early during startup causes a crash loop. The startup probe disables the liveness check until the app is confirmed alive, then hands over to the liveness probe for ongoing monitoring.

### Rolling update with zero downtime

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 1        # Spin up 1 new pod before taking down old ones
    maxUnavailable: 0  # Never reduce capacity below desired replicas
```

`maxUnavailable: 0` guarantees zero-downtime deployments. Kubernetes will not remove an old pod until a new one passes its readiness probe.

### Resource requests and limits on every container

```yaml
resources:
  requests:
    memory: "64Mi"
    cpu: "100m"
  limits:
    memory: "128Mi"
    cpu: "250m"
```

Without resource constraints, a runaway pod can starve other workloads on the node. Requests tell the scheduler where to place the pod; limits cap what it can consume.

### Helm for environment-separated deployment

One chart, multiple values files:

```bash
# Development
helm upgrade --install node-app ./helm/kubernetes-app -f values-dev.yaml

# Production
helm upgrade --install node-app ./helm/kubernetes-app -f values-prod.yaml
```

No duplicated manifests. Environment differences live in values files, not in the manifests themselves.

---

## Quick start

```powershell
# 1. Start minikube
minikube start --driver=docker

# 2. Enable Ingress
minikube addons enable ingress

# 3. Point Docker at minikube's daemon
minikube docker-env | Invoke-Expression

# 4. Build image
cd app/
docker build -t node-app:latest .

# 5. Deploy
cd ../
kubectl apply -f k8s/

# 6. Run tunnel (keep open in separate terminal)
minikube tunnel

# 7. Test
curl http://node-app.local/
```

Full step-by-step guide: [IMPLEMENTATION.md](IMPLEMENTATION.md)

---

## Proof of implementation

| What | Command | Expected |
|---|---|---|
| Pods running | `kubectl get pods` | 2/2 Running |
| Service exists | `kubectl get service` | node-app-service ClusterIP |
| Ingress routing | `kubectl get ingress` | node-app.local → node-app-service |
| App responding | `curl http://node-app.local/` | JSON response |
| Probes configured | `kubectl describe pod -l app=node-app` | readiness + liveness + startup |
| Helm release | `helm list` | node-app deployed |

---

## Related projects

- [Cloud-Native Static Platform on AWS](https://doraejangue.com/projects/cloud-platform) — the primary delivery track (S3 + CloudFront)
- [Dual-Track CI/CD Pipeline](https://doraejangue.com/projects/cicd-pipeline) — GitHub Actions pipeline that deploys to this Kubernetes cluster

---

## Author

**Huguette Dora Edjangue** — Platform & DevOps Engineer · London / Remote

[doraejangue.com](https://doraejangue.com) · [LinkedIn](https://linkedin.com/in/hugdora) · [GitHub](https://github.com/hugdora)
