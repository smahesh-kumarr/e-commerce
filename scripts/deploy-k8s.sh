#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Fastkart — Phase II Kubernetes Deployment Script (Ubuntu / Linux)
# Deploys:
#   - Namespace, ConfigMap, Secret
#   - MongoDB (local hostPath storage + Deployment + ClusterIP Service) + DB Seed Job
#   - 5 Backend Microservices (auth, catalog, cart, order, payment)
#   - Frontend Client (Deployment + NodePort :30080)
#   - Ingress (nginx path-based routing)
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
K8S_DIR="${ROOT_DIR}/k8s"
NAMESPACE="fastkart"

SKIP_SEED="false"
SKIP_INGRESS="false"
ACTION="deploy"

usage() {
  cat <<EOF
Usage: $(basename "$0") [options]

Options:
  --skip-seed      Skip running the MongoDB seed Job
  --skip-ingress   Skip applying the Ingress resource
  --status         Show current Fastkart resources and access URL
  --delete         Delete the '${NAMESPACE}' deployment from the cluster
  -h, --help       Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-seed)
      SKIP_SEED="true"
      shift
      ;;
    --skip-ingress)
      SKIP_INGRESS="true"
      shift
      ;;
    --status)
      ACTION="status"
      shift
      ;;
    --delete|--teardown)
      ACTION="delete"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if ! command -v kubectl >/dev/null 2>&1; then
  echo "Error: kubectl CLI is not installed or not in PATH." >&2
  exit 1
fi

if ! kubectl cluster-info >/dev/null 2>&1; then
  echo "Error: Cannot connect to a Kubernetes cluster. Check KUBECONFIG / cluster status." >&2
  exit 1
fi

print_status() {
  echo ""
  echo "======================================================================"
  echo "Fastkart Cluster Resources (namespace: ${NAMESPACE})"
  echo "======================================================================"
  kubectl get pods,svc,ingress -n "${NAMESPACE}"

  local node_ip
  node_ip=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}' 2>/dev/null || true)
  if [[ -z "${node_ip}" ]]; then
    node_ip="<VM-IP>"
  fi

  echo ""
  echo "======================================================================"
  echo "Application Access"
  echo "  Browser (NodePort) : http://${node_ip}:30080"
  echo "  (If using Minikube): minikube service client -n ${NAMESPACE} --url"
  echo ""
  echo "Demo Accounts (created by seed job):"
  echo "  Customer : user@demo.com  / User@123"
  echo "  Admin    : admin@demo.com / Admin@123"
  echo "======================================================================"
}

if [[ "${ACTION}" == "status" ]]; then
  print_status
  exit 0
fi

if [[ "${ACTION}" == "delete" ]]; then
  echo "Deleting namespace '${NAMESPACE}'..."
  kubectl delete namespace "${NAMESPACE}" --ignore-not-found
  echo "Fastkart removed from cluster."
  exit 0
fi

# ------------------------------------------------------------------------------
# 1. Namespace, ConfigMap & Secrets
# ------------------------------------------------------------------------------
echo "[1/6] Applying Namespace, ConfigMap, and Secret..."
kubectl apply -f "${K8S_DIR}/00-namespace.yaml"
kubectl apply -f "${K8S_DIR}/01-configmap.yaml"
kubectl apply -f "${K8S_DIR}/02-secret.yaml"

# ------------------------------------------------------------------------------
# 2. MongoDB (Local VM hostPath Storage)
# ------------------------------------------------------------------------------
echo "[2/6] Deploying MongoDB with local hostPath storage..."
kubectl apply -f "${K8S_DIR}/03-mongodb.yaml"
echo "  Waiting for MongoDB to become ready..."
kubectl rollout status deployment/mongodb -n "${NAMESPACE}" --timeout=180s

# ------------------------------------------------------------------------------
# 3. Seed Database
# ------------------------------------------------------------------------------
if [[ "${SKIP_SEED}" == "false" ]]; then
  echo "[3/6] Seeding MongoDB catalog & demo users..."
  kubectl delete job fastkart-db-seed -n "${NAMESPACE}" --ignore-not-found
  kubectl apply -f "${K8S_DIR}/04-seed-job.yaml"
  kubectl wait --for=condition=complete job/fastkart-db-seed -n "${NAMESPACE}" --timeout=120s
  echo "  Database seeded."
else
  echo "[3/6] Skipping database seed job (--skip-seed)."
fi

# ------------------------------------------------------------------------------
# 4. Backend Microservices
# ------------------------------------------------------------------------------
echo "[4/6] Deploying backend microservices..."
kubectl apply -f "${K8S_DIR}/05-auth-service.yaml"
kubectl apply -f "${K8S_DIR}/06-catalog-service.yaml"
kubectl apply -f "${K8S_DIR}/07-cart-service.yaml"
kubectl apply -f "${K8S_DIR}/08-order-service.yaml"
kubectl apply -f "${K8S_DIR}/09-payment-service.yaml"

# ------------------------------------------------------------------------------
# 5. Frontend (NodePort :30080) & Ingress
# ------------------------------------------------------------------------------
echo "[5/6] Deploying frontend client (NodePort 30080)..."
kubectl apply -f "${K8S_DIR}/10-client.yaml"

if [[ "${SKIP_INGRESS}" == "false" ]]; then
  echo "  Applying Ingress..."
  kubectl apply -f "${K8S_DIR}/11-ingress.yaml"
else
  echo "  Skipping Ingress (--skip-ingress)."
fi

# ------------------------------------------------------------------------------
# 6. Wait for Application Rollout
# ------------------------------------------------------------------------------
echo "[6/6] Waiting for all microservices and frontend pods to become ready..."
for deploy in auth-service catalog-service cart-service order-service payment-service client; do
  kubectl rollout status "deployment/${deploy}" -n "${NAMESPACE}" --timeout=180s
done

print_status
