#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Fastkart — Phase I Docker Image Build Script (Ubuntu / Linux)
# Builds 6 separate container images:
#   1. client (React + Vite + Nginx)
#   2. auth-service
#   3. catalog-service
#   4. cart-service
#   5. order-service
#   6. payment-service
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

IMAGE_PREFIX="${IMAGE_PREFIX:-fastkart}"
IMAGE_TAG="${IMAGE_TAG:-latest}"
VITE_API_URL="${VITE_API_URL:-/api/v1}"
PUSH_IMAGES="${PUSH_IMAGES:-false}"
RUNTIME_TARGET="none"
KIND_CLUSTER="${KIND_CLUSTER:-kind}"
NO_CACHE_FLAG=""

usage() {
  cat <<EOF
Usage: $(basename "$0") [options]

Options:
  -p, --prefix <prefix>   Image prefix/namespace (default: fastkart)
  -t, --tag <tag>         Image tag (default: latest)
  --api-url <url>         Frontend VITE_API_URL build arg (default: /api/v1)
  --push                  Push images to registry after building
  --minikube              Load built images into Minikube
  --k3s                   Import built images into k3s containerd
  --microk8s              Import built images into MicroK8s containerd
  --kind [cluster]        Load built images into Kind cluster (default: kind)
  --no-cache              Build Docker images without cache
  -h, --help              Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -p|--prefix)
      IMAGE_PREFIX="$2"
      shift 2
      ;;
    -t|--tag)
      IMAGE_TAG="$2"
      shift 2
      ;;
    --api-url)
      VITE_API_URL="$2"
      shift 2
      ;;
    --push)
      PUSH_IMAGES="true"
      shift
      ;;
    --minikube)
      RUNTIME_TARGET="minikube"
      shift
      ;;
    --k3s)
      RUNTIME_TARGET="k3s"
      shift
      ;;
    --microk8s)
      RUNTIME_TARGET="microk8s"
      shift
      ;;
    --kind)
      RUNTIME_TARGET="kind"
      if [[ $# -gt 1 && "$2" != -* ]]; then
        KIND_CLUSTER="$2"
        shift 2
      else
        shift
      fi
      ;;
    --no-cache)
      NO_CACHE_FLAG="--no-cache"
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

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker CLI is not installed or not in PATH." >&2
  exit 1
fi

BUILT_IMAGES=()

build_image() {
  local name="$1"
  local dockerfile="$2"
  local context="$3"
  shift 3
  local full_image="${IMAGE_PREFIX}/${name}:${IMAGE_TAG}"

  echo ""
  echo "======================================================================"
  echo "Building ${full_image}"
  echo "  Dockerfile : ${dockerfile}"
  echo "  Context    : ${context}"
  echo "======================================================================"

  docker build \
    ${NO_CACHE_FLAG} \
    -f "${dockerfile}" \
    -t "${full_image}" \
    "$@" \
    "${context}"

  BUILT_IMAGES+=("${full_image}")
}

# 1. Frontend (Client)
build_image \
  "client" \
  "${ROOT_DIR}/client/Dockerfile" \
  "${ROOT_DIR}/client" \
  --build-arg "VITE_API_URL=${VITE_API_URL}"

# 2. Backend Microservices (separate image per service)
build_image "auth-service"    "${ROOT_DIR}/server/Dockerfile.auth"    "${ROOT_DIR}/server"
build_image "catalog-service" "${ROOT_DIR}/server/Dockerfile.catalog" "${ROOT_DIR}/server"
build_image "cart-service"    "${ROOT_DIR}/server/Dockerfile.cart"    "${ROOT_DIR}/server"
build_image "order-service"   "${ROOT_DIR}/server/Dockerfile.order"   "${ROOT_DIR}/server"
build_image "payment-service" "${ROOT_DIR}/server/Dockerfile.payment" "${ROOT_DIR}/server"

# Optional: Push to registry
if [[ "${PUSH_IMAGES}" == "true" ]]; then
  echo ""
  echo "Pushing images to registry..."
  for img in "${BUILT_IMAGES[@]}"; do
    docker push "${img}"
  done
fi

# Optional: Load/Import into local Ubuntu Kubernetes runtime
case "${RUNTIME_TARGET}" in
  minikube)
    echo ""
    echo "Loading images into Minikube..."
    for img in "${BUILT_IMAGES[@]}"; do
      minikube image load "${img}"
    done
    ;;
  k3s)
    echo ""
    echo "Importing images into k3s containerd..."
    for img in "${BUILT_IMAGES[@]}"; do
      docker save "${img}" | sudo k3s ctr images import -
    done
    ;;
  microk8s)
    echo ""
    echo "Importing images into MicroK8s containerd..."
    for img in "${BUILT_IMAGES[@]}"; do
      docker save "${img}" | sudo microk8s ctr image import -
    done
    ;;
  kind)
    echo ""
    echo "Loading images into Kind cluster '${KIND_CLUSTER}'..."
    for img in "${BUILT_IMAGES[@]}"; do
      kind load docker-image "${img}" --name "${KIND_CLUSTER}"
    done
    ;;
  none)
    ;;
esac

echo ""
echo "======================================================================"
echo "Phase I Complete — Built ${#BUILT_IMAGES[@]} images:"
for img in "${BUILT_IMAGES[@]}"; do
  echo "  - ${img}"
done
echo "======================================================================"
