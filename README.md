# Fastkart — E-Commerce App (Docker & Kubernetes Guide)

Fastkart is an online shopping app split into small, separate services (Login/Auth, Products, Cart, Orders, Payments, and Frontend) with a MongoDB database. Everything runs in Docker containers and deploys to a local Ubuntu Kubernetes cluster.

---

## Project Structure

```text
E_commerce/
├── client/                  # Frontend website (React + Nginx)
│   ├── nginx/               # Nginx config to serve website & forward /api calls
│   └── Dockerfile           # Builds the frontend image
├── server/                  # Backend APIs (Node.js + Express)
│   ├── src/services/        # 5 services: auth, catalog, cart, order, payment
│   ├── src/scripts/seed.js  # Adds sample products & demo users to MongoDB
│   ├── Dockerfile.auth      # Builds auth-service image
│   ├── Dockerfile.catalog   # Builds catalog-service image
│   ├── Dockerfile.cart      # Builds cart-service image
│   ├── Dockerfile.order     # Builds order-service image
│   └── Dockerfile.payment   # Builds payment-service image
├── k8s/                     # Kubernetes YAML files (namespace, DB, services, ingress)
└── scripts/
    ├── build-images.sh      # Phase I: builds, tags, and pushes all 6 Docker images
    └── deploy-k8s.sh        # Phase II: deploys everything to Kubernetes
```

---

## Phase I — Docker (Build & Push Images)

### Images Built (6 Total)
1. `maheshkumars772/fastkart-client:latest` — Frontend website (port `80`)
2. `maheshkumars772/fastkart-auth-service:latest` — Login & Signup (port `5001`)
3. `maheshkumars772/fastkart-catalog-service:latest` — Products list (port `5002`)
4. `maheshkumars772/fastkart-cart-service:latest` — Shopping bag (port `5003`)
5. `maheshkumars772/fastkart-order-service:latest` — Orders (port `5004`)
6. `maheshkumars772/fastkart-payment-service:latest` — Card & QR payments (port `5005`)

### Run the Build Script (on Ubuntu VM)

```bash
chmod +x scripts/build-images.sh

# Build images only (saved locally on your machine)
./scripts/build-images.sh

# Build AND push to Docker Hub (asks for your Docker Hub password/token)
./scripts/build-images.sh --push
```

*(If using Minikube, Kind, or k3s without Docker Hub, add `--minikube`, `--kind`, or `--k3s`.)*

### Want to Push to Your Own Docker Hub?
1. Run the script with your Docker Hub username and tag:
   ```bash
   ./scripts/build-images.sh -u YOUR_DOCKERHUB_USERNAME -t v1 --push
   ```
2. Update the `image:` name in these Kubernetes files so K8s pulls **your** images:
   - `k8s/04-seed-job.yaml`
   - `k8s/05-auth-service.yaml`
   - `k8s/06-catalog-service.yaml`
   - `k8s/07-cart-service.yaml`
   - `k8s/08-order-service.yaml`
   - `k8s/09-payment-service.yaml`
   - `k8s/10-client.yaml`

   Or update all of them in one command:
   ```bash
   sed -i 's|maheshkumars772/|YOUR_DOCKERHUB_USERNAME/|g' k8s/*.yaml
   sed -i 's|:latest|:v1|g' k8s/*.yaml
   ```

---

## Phase II — Kubernetes (Deploy the App)

### What Gets Created in Kubernetes (Namespace: `fastkart`)
- **Settings & Passwords:** `01-configmap.yaml` (service URLs, limits) and `02-secret.yaml` (DB & login secret)
- **Database:** `03-mongodb.yaml` (MongoDB saved to `/var/lib/fastkart-mongodb` on your VM)
- **Sample Data:** `04-seed-job.yaml` (loads 24 products + demo users once MongoDB starts)
- **Backend Pods:** `05` to `09` YAML files (2 copies of each backend service)
- **Frontend Website:** `10-client.yaml` (opens port **`30080`** so you can use the site in your browser)
- **Ingress (Optional):** `11-ingress.yaml` (routes URLs if an NGINX Ingress Controller is installed)

### Deploy to Your Cluster

> **Single-node kubeadm tip:** If pods get stuck in `Pending`, allow pods on the master node:
> ```bash
> kubectl taint nodes --all node-role.kubernetes.io/control-plane-
> ```

Run the deploy script:
```bash
chmod +x scripts/deploy-k8s.sh
./scripts/deploy-k8s.sh
```

Other helpful script options:
```bash
./scripts/deploy-k8s.sh --status    # Show running pods, services, and browser URL
./scripts/deploy-k8s.sh --delete    # Remove the entire app from Kubernetes
```

### Open in Browser & Login
Open **`http://<YOUR-VM-IP>:30080`** (example: `http://10.0.2.15:30080`).

Demo accounts created automatically:
- **Customer:** `user@demo.com` / `User@123`
- **Admin:** `admin@demo.com` / `Admin@123`

*(For payments, use test card `4242 4242 4242 4242` or the UPI QR `Always Succeeds` option.)*

---

## Helpful Kubernetes Commands

### Check What Is Running
```bash
kubectl get pods -n fastkart          # Check if all pods are Running (1/1 or 2/2)
kubectl get svc -n fastkart           # See all services and NodePort (30080)
kubectl get all -n fastkart           # See everything in the fastkart namespace
```

### View Logs (If Something Goes Wrong)
```bash
kubectl logs -n fastkart job/fastkart-db-seed      # Check if sample data loaded
kubectl logs -n fastkart -l app=auth-service       # Login/signup logs
kubectl logs -n fastkart -l app=client             # Frontend Nginx logs
kubectl logs -n fastkart -l app=mongodb            # Database logs
```

### Go Inside a Pod (Shell Access)
```bash
# Open terminal inside frontend or any backend pod
kubectl exec -it -n fastkart deploy/client -- sh
kubectl exec -it -n fastkart deploy/auth-service -- sh

# Open MongoDB shell to check stored data
kubectl exec -it -n fastkart deploy/mongodb -- \
  mongo -u fastkart_admin -p FastkartMongoSecret2026 --authenticationDatabase admin cloud_ecommerce
```

### Restart or Scale
```bash
# Restart frontend after pushing a new image
kubectl rollout restart deployment/client -n fastkart

# Run 3 copies of catalog-service
kubectl scale deployment/catalog-service -n fastkart --replicas=3
```
