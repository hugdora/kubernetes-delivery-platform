# Kubernetes Delivery Platform — Implementation Guide

Follow these steps in order. Each step builds on the previous one.

---

## Prerequisites check

Run these first to confirm everything is installed:

```powershell
minikube version
kubectl version --client
docker --version
helm version
```

---

## Step 1 — Start minikube

```powershell
minikube start --driver=docker

# Verify cluster is running
kubectl cluster-info
kubectl get nodes
```

Expected output: one node named `minikube` with STATUS = Ready

---

## Step 2 — Enable Ingress addon

```powershell
minikube addons enable ingress

# Wait for ingress controller to be ready (takes ~60s)
kubectl wait --namespace ingress-nginx \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/component=controller \
  --timeout=120s

# Verify
kubectl get pods -n ingress-nginx
```

---

## Step 3 — Point Docker at minikube's registry

This makes Docker images you build available inside the cluster.

```powershell
# Windows PowerShell
minikube docker-env | Invoke-Expression

# Verify — you should see minikube's Docker daemon
docker info | Select-String "Name"
```

---

## Step 4 — Build the Docker image

```powershell
cd app/

docker build -t node-app:latest .

# Verify image exists
docker images | Select-String "node-app"
```

---

## Step 5 — Apply Kubernetes manifests

```powershell
cd ../

# Apply in the correct order
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml

# Watch pods come up
kubectl get pods -w
```

Wait until both pods show STATUS = Running and READY = 1/1

---

## Step 6 — Verify everything is running

```powershell
# Check pods
kubectl get pods

# Check service
kubectl get service node-app-service

# Check ingress
kubectl get ingress

# Check configmap
kubectl get configmap node-app-config

# Describe a pod to see probe configuration
kubectl describe pod -l app=node-app
```

---

## Step 7 — Add hostname to hosts file

```powershell
# Run as Administrator
Add-Content -Path "C:\Windows\System32\drivers\etc\hosts" `
  -Value "127.0.0.1 node-app.local"
```

---

## Step 8 — Get minikube tunnel running

Ingress requires the minikube tunnel to expose the cluster to localhost.
Open a **new terminal** and run (keep it open):

```powershell
minikube tunnel
```

---

## Step 9 — Test the app

Open browser or run:

```powershell
# Main endpoint
curl http://node-app.local/

# Readiness probe
curl http://node-app.local/ready

# Liveness probe
curl http://node-app.local/live

# Health summary
curl http://node-app.local/health
```

Expected response from /:
```json
{
  "message": "Kubernetes Delivery Platform — Node.js/Express",
  "version": "1.0.0",
  "environment": "production",
  "platform": {
    "runtime": "Node.js v18.x.x",
    "uptime": "42s",
    "hostname": "node-app-xxxxxxxxx-xxxxx"
  },
  "pipeline": "GitHub → Docker → Registry → Kubernetes → Ingress"
}
```

---

## Step 10 — Deploy with Helm (alternative to kubectl apply)

```powershell
# Install using Helm chart
helm install node-app ./helm/kubernetes-app

# Or upgrade if already installed
helm upgrade --install node-app ./helm/kubernetes-app

# Verify Helm release
helm list
helm status node-app
```

---

## Step 11 — Test rolling update (proof of zero-downtime)

Update the app version and redeploy:

```powershell
# Edit server.js — change APP_VERSION or the message text
# Then rebuild the image
docker build -t node-app:v2 .

# Update the deployment image
kubectl set image deployment/node-app node-app=node-app:v2

# Watch the rolling update
kubectl rollout status deployment/node-app

# Verify — old pods terminate only after new ones are ready
kubectl get pods -w
```

---

## Step 12 — Take screenshots for portfolio

Capture these for your portfolio documentation:

1. `kubectl get pods` — both pods Running 1/1
2. `kubectl describe pod -l app=node-app` — showing probe configuration
3. `curl http://node-app.local/` — JSON response in terminal
4. `kubectl get ingress` — Ingress with ADDRESS populated
5. `kubectl rollout status deployment/node-app` — rolling update completing
6. `helm list` — Helm release listed

---

## Useful commands

```powershell
# View logs from all pods
kubectl logs -l app=node-app --all-containers

# View logs from specific pod
kubectl logs <pod-name>

# Get a shell inside a pod
kubectl exec -it <pod-name> -- sh

# Scale replicas
kubectl scale deployment node-app --replicas=3

# Roll back to previous version
kubectl rollout undo deployment/node-app

# View rollout history
kubectl rollout history deployment/node-app

# Delete everything
kubectl delete -f k8s/
```

---

## Cleanup

```powershell
# Remove all resources
kubectl delete -f k8s/

# Or if using Helm
helm uninstall node-app

# Stop minikube (keeps the cluster)
minikube stop

# Delete minikube cluster entirely
minikube delete
```
