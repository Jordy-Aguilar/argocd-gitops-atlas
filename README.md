# GitOps Atlas: despliegue GitOps con Argo CD y Kubernetes

Guía interactiva de GitOps (HTML, CSS y JS puros) desplegada en Kubernetes con Argo CD. El repositorio es la fuente de verdad.

La página explica por qué GitOps, el flujo Git → Argo CD → clúster, la arquitectura de los recursos, los manifiestos con puntos clave, el escalado del HPA (simulador y gráfica en el tiempo) y el rollback. Incluye una sección de comandos en orden (con casillas, ventanas A y B para la segunda terminal y soluciones a los errores más comunes) y un repaso de 7 preguntas. Es una demostración educativa: las simulaciones no se conectan a ningún clúster.

## Estructura

```
├── web/                 # Código fuente de la página
│   ├── index.html
│   ├── styles.css
│   ├── script.js
│   └── manifests.js     # copia de los manifiestos (generada)
├── k8s/                 # Manifiestos que Argo CD sincroniza
│   ├── deployment.yml   # nginx oficial, 2 réplicas, requests y limits, probes
│   ├── service.yml      # NodePort 30080 -> puerto 80
│   ├── hpa.yml          # 2 a 5 réplicas, 50 % de CPU
│   └── configmap.yml    # contenido de la página (generado desde web/)
├── bootstrap/
│   └── application.yml  # Application de Argo CD con Automated Sync
├── scripts/
│   └── build.js         # regenera manifests.js y configmap.yml
└── DESIGN.md            # Notas del estilo visual
```

No hace falta construir imágenes ni tener cuenta de Docker Hub: el Deployment usa la imagen oficial `nginx:1.29-alpine` y monta la página desde un ConfigMap.

## Ver la página en local

Abre `web/index.html` en el navegador. Las fuentes se cargan desde Google Fonts, así que hace falta internet para verlas igual.

## Pasos de despliegue

1. **Instalar Metrics Server** y Argo CD en el clúster.
2. **Crear la Application:** `kubectl apply -f bootstrap/application.yml`.
3. **Probar:** abrir `http://<IP-del-nodo>:30080`.
4. **Escalar:** generar carga contra el Service y observar `kubectl get hpa -n gitops-atlas -w`.
5. **Demostrar GitOps:** hacer un cambio en `k8s/` (por ejemplo `maxReplicas` en `hpa.yml`), commit y push, y comprobar que Argo CD sincroniza.

## Regenerar los archivos derivados

Si cambias archivos de `web/` o los manifiestos, ejecuta (necesita Node.js):

```bash
node scripts/build.js
```

Esto actualiza `web/manifests.js` y `k8s/configmap.yml`. Después haz commit y push.

Cuando Argo CD sincroniza un ConfigMap montado como volumen, los Pods ven los archivos nuevos en aproximadamente un minuto, sin reiniciarse.
