// GitOps Atlas: interacciones de la guía (flujo, arquitectura, manifiestos, HPA, rollback).
// Todo es una simulación local: no se conecta a ningún clúster.
(() => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const rand = (min, max) => Math.random() * (max - min) + min;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Decoración del hero ---------- */
    const stars = $('#stars');
    if (stars) {
        for (let i = 0; i < 70; i++) {
            const s = document.createElement('i');
            const size = rand(1, 2.6).toFixed(1) + 'px';
            s.style.cssText = `left:${rand(0, 100).toFixed(1)}%;top:${rand(0, 100).toFixed(1)}%;` +
                `width:${size};height:${size};animation-delay:${rand(0, 4).toFixed(1)}s;` +
                `animation-duration:${rand(3, 6).toFixed(1)}s`;
            stars.appendChild(s);
        }
    }

    const barcode = $('#barcode');
    if (barcode) {
        for (let i = 0; i < 44; i++) {
            const bar = document.createElement('i');
            bar.style.flex = String(Math.round(rand(1, 4)));
            bar.style.opacity = String(rand(0.55, 1).toFixed(2));
            barcode.appendChild(bar);
        }
    }

    /* ---------- Reloj UTC del pie ---------- */
    const clock = $('#clock');
    const tick = () => {
        if (clock) clock.textContent = 'UTC ' + new Date().toISOString().slice(11, 19);
    };
    tick();
    setInterval(tick, 1000);

    /* ---------- Menú móvil ---------- */
    const toggle = $('#nav-toggle');
    const links = $('#nav-links');
    if (toggle && links) {
        const setOpen = (open) => {
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
            links.classList.toggle('open', open);
        };
        toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
        $$('a', links).forEach((a) => a.addEventListener('click', () => setOpen(false)));
    }

    /* ---------- Barra de progreso y menú activo ---------- */
    const progress = $('#progress');
    const updateProgress = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? window.scrollY / max : 0;
        if (progress) progress.style.width = Math.min(100, Math.max(0, ratio * 100)).toFixed(1) + '%';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();

    if ('IntersectionObserver' in window && links) {
        const spy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                $$('a', links).forEach((a) => {
                    if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
                    else a.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('main section[id]').forEach((section) => spy.observe(section));
    }

    /* ---------- Aparición suave al hacer scroll ---------- */
    const revealTargets = $$('.lede, .compare, .route, .detail, .arch, .tabs, .manifest, .sim, .timeline, .rb-actions, .rb-grid, .guion-bar, #cmd-list, .quiz, .gloss, .footnote');
    revealTargets.forEach((el) => el.classList.add('reveal'));
    if ('IntersectionObserver' in window && !reduceMotion) {
        const reveal = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    reveal.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });
        revealTargets.forEach((el) => reveal.observe(el));
    } else {
        revealTargets.forEach((el) => el.classList.add('in'));
    }

    /* ---------- Copiar al portapapeles ---------- */
    async function copyText(text, button) {
        try {
            await navigator.clipboard.writeText(text);
        } catch (error) {
            const area = document.createElement('textarea');
            area.value = text;
            area.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
            document.body.appendChild(area);
            area.select();
            try { document.execCommand('copy'); } catch (e) { /* sin portapapeles */ }
            area.remove();
        }
        const original = button.dataset.label || button.textContent;
        button.dataset.label = original;
        button.textContent = 'Copiado';
        setTimeout(() => { button.textContent = original; }, 1500);
    }

    /* ---------- Flujo GitOps ---------- */
    // Cada línea: [clase, prefijo, texto]
    const FLOW = [
        {
            status: 'Git · nueva revisión',
            title: '1. Haces un cambio y lo subes',
            body: 'Editas un manifiesto de la carpeta k8s/, por ejemplo la versión de la imagen, y lo subes a la rama main. Desde ese momento, Git guarda el estado que quieres para el clúster.',
            term: [
                ['o', '', '# ejemplo ilustrativo'],
                ['p', '$ ', 'git commit -am "Actualiza imagen a 1.1.0"'],
                ['o', '', '[main a1b2c3d] Actualiza imagen a 1.1.0'],
                ['p', '$ ', 'git push origin main'],
                ['o', '', '   9f8e7d6..a1b2c3d  main -> main'],
            ],
        },
        {
            status: 'Argo CD · OutOfSync',
            title: '2. Argo CD detecta el cambio',
            body: 'Argo CD consulta el repositorio de forma periódica (cada 3 minutos por defecto). Si no quieres esperar, puedes pulsar Refresh o configurar un webhook para que reaccione al instante.',
            term: [
                ['o', '', '# ejemplo ilustrativo'],
                ['p', '$ ', 'argocd app get gitops-atlas --refresh'],
                ['o', '', 'Name:           argocd/gitops-atlas'],
                ['a', '', 'Sync Status:    OutOfSync from main (a1b2c3d)'],
                ['o', '', 'Health Status:  Healthy'],
            ],
        },
        {
            status: 'Argo CD · Comparando',
            title: '3. Compara Git con el clúster',
            body: 'Argo CD compara los manifiestos de la carpeta k8s/ con los recursos que existen en Kubernetes. La diferencia entre los dos es exactamente lo que hay que aplicar.',
            term: [
                ['o', '', '# ejemplo ilustrativo'],
                ['p', '$ ', 'argocd app diff gitops-atlas'],
                ['o', '', '===== apps/Deployment gitops-atlas/gitops-atlas ====='],
                ['d', '', '-         image: usuario/gitops-atlas:1.0.0'],
                ['a', '', '+         image: usuario/gitops-atlas:1.1.0'],
            ],
        },
        {
            status: 'Argo CD · Synced · Healthy',
            title: '4. Sincroniza el clúster',
            body: 'Con Automated Sync, Argo CD aplica la diferencia sin que nadie pulse Sync. Kubernetes hace un despliegue gradual y la Application queda Synced y Healthy. Con prune borra lo que quitaste de Git, y con selfHeal revierte los cambios manuales.',
            term: [
                ['o', '', '# ejemplo ilustrativo'],
                ['p', '$ ', 'kubectl get pods -n gitops-atlas'],
                ['o', '', 'NAME                          READY   STATUS    AGE'],
                ['a', '', 'gitops-atlas-7c9d8b6f5-abcde  1/1     Running   12s'],
                ['a', '', 'gitops-atlas-7c9d8b6f5-fghij  1/1     Running   9s'],
                ['p', '$ ', 'argocd app get gitops-atlas'],
                ['a', '', 'Sync Status:    Synced to main (a1b2c3d)'],
                ['a', '', 'Health Status:  Healthy'],
            ],
        },
    ];

    const stepButtons = $$('.step');
    const flowStatus = $('#flow-status');
    const flowTitle = $('#flow-title');
    const flowBody = $('#flow-body');
    const flowTerm = $('#flow-term');
    const flowPlay = $('#flow-play');
    let current = 0;
    let timer = null;

    function renderStep(index) {
        current = index;
        const data = FLOW[index];
        stepButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));
        flowStatus.textContent = data.status;
        flowTitle.textContent = data.title;
        flowBody.textContent = data.body;
        flowTerm.textContent = '';
        data.term.forEach(([cls, prefix, text]) => {
            if (prefix) {
                const p = document.createElement('span');
                p.className = 'p';
                p.textContent = prefix;
                flowTerm.appendChild(p);
            }
            const t = document.createElement('span');
            t.className = cls;
            t.textContent = text;
            flowTerm.appendChild(t);
            flowTerm.appendChild(document.createTextNode('\n'));
        });
    }

    function stop() {
        clearInterval(timer);
        timer = null;
        flowPlay.textContent = 'Reproducir';
    }

    function play() {
        stop();
        renderStep(0);
        flowPlay.textContent = 'Pausar';
        timer = setInterval(() => {
            if (current >= FLOW.length - 1) {
                stop();
                return;
            }
            renderStep(current + 1);
        }, 3500);
    }

    stepButtons.forEach((btn, i) => btn.addEventListener('click', () => {
        stop();
        renderStep(i);
    }));
    flowPlay.addEventListener('click', () => (timer ? stop() : play()));
    $$('[data-autoplay]').forEach((a) => a.addEventListener('click', () => setTimeout(play, 700)));
    renderStep(0);

    /* ---------- Arquitectura interactiva ---------- */
    const ARCH = {
        dev: 'Tú: editas los manifiestos, haces commit y lo subes con git push. Es lo único que haces a mano.',
        git: 'Repositorio público en GitHub. La carpeta k8s/ contiene deployment.yml, service.yml, hpa.yml y configmap.yml. Es la fuente de verdad.',
        argo: 'Argo CD (namespace argocd) vigila el repositorio, compara con el clúster y sincroniza. La Application usa Automated Sync, con prune y selfHeal.',
        metrics: 'Metrics Server (namespace kube-system) mide la CPU y la memoria de los Pods. Sin él, el HPA no puede calcular la utilización.',
        hpa: 'HorizontalPodAutoscaler: mínimo 2 y máximo 5 réplicas, con objetivo de 50 % de CPU sobre el request (50m).',
        deploy: 'Deployment: 2 réplicas iniciales, labels app: gitops-atlas, requests y limits de CPU y memoria, y el puerto 80 expuesto.',
        pods: 'Pods de nginx: entre 2 y 5, según decida el HPA. Cada Pod pide 50m de CPU y 64Mi de memoria.',
        cm: 'ConfigMap: contiene index.html, styles.css, script.js y manifests.js. Se monta en /usr/share/nginx/html.',
        svc: 'Service NodePort: port 80, targetPort http y nodePort 30080. Elige los Pods por la etiqueta app: gitops-atlas.',
        user: 'Navegador: entra por http://IP-del-nodo:30080 y llega a uno de los Pods a través del Service.',
    };
    const archInfo = $('#arch-info');
    const archNodes = $$('#arch .node');
    function selectNode(node) {
        archNodes.forEach((n) => n.classList.toggle('on', n === node));
        archInfo.textContent = ARCH[node.dataset.node] || '';
    }
    archNodes.forEach((node) => {
        node.addEventListener('mouseenter', () => selectNode(node));
        node.addEventListener('focus', () => selectNode(node));
        node.addEventListener('click', () => selectNode(node));
        node.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                selectNode(node);
            }
        });
    });
    if (reduceMotion) $$('#arch animateMotion').forEach((m) => m.closest('circle').remove());

    /* ---------- Manifiestos con puntos clave ---------- */
    // find: texto de la primera línea a resaltar. count: cuántas líneas resaltar.
    const MANIFEST_INFO = {
        'deployment.yml': {
            points: [
                { title: '2 réplicas iniciales', body: 'Kubernetes arranca 2 Pods. Después el HPA puede subir hasta 5.', find: 'replicas: 2', count: 1 },
                { title: 'Selector', body: 'El selector (app: gitops-atlas) debe coincidir con las labels de la plantilla de Pods.', find: 'selector:', count: 3 },
                { title: 'Labels de los Pods', body: 'Las labels de la plantilla son las que el Service y el selector usan para encontrar los Pods.', find: 'template:', count: 4 },
                { title: 'Requests y limits', body: 'El HPA calcula el porcentaje de CPU sobre el request (50m). Los limits topan el consumo.', find: 'resources:', count: 7 },
                { title: 'Puerto expuesto', body: 'containerPort 80 con el nombre http. El Service lo referencia por ese nombre.', find: 'ports:', count: 3 },
                { title: 'Página desde el ConfigMap', body: 'El volumen monta el ConfigMap en la carpeta que nginx sirve.', find: 'volumeMounts:', count: 4 },
                { title: 'Probes', body: 'El readiness evita enviar tráfico a un Pod que todavía no responde.', find: 'readinessProbe:', count: 6 },
            ],
            cmds: [
                'kubectl get deploy,pods -n gitops-atlas',
                'kubectl get pods -n gitops-atlas -l app=gitops-atlas',
                'kubectl describe deploy gitops-atlas -n gitops-atlas',
            ],
        },
        'service.yml': {
            points: [
                { title: 'Tipo NodePort', body: 'Abre un puerto en cada nodo para entrar desde fuera del clúster.', find: 'type: NodePort', count: 1 },
                { title: 'Asociado por etiquetas', body: 'El selector elige los Pods con la label app: gitops-atlas.', find: 'selector:', count: 2 },
                { title: 'port, targetPort y nodePort', body: 'El Service escucha en el 80, reenvía al puerto http (80) del contenedor y se publica en el 30080 del nodo.', find: 'port: 80', count: 3 },
            ],
            cmds: [
                'kubectl get svc -n gitops-atlas',
                'kubectl get endpoints gitops-atlas -n gitops-atlas',
                'curl -I http://IP-DEL-NODO:30080',
            ],
        },
        'hpa.yml': {
            points: [
                { title: 'Asociado al Deployment', body: 'scaleTargetRef apunta al Deployment gitops-atlas, que es el que escala.', find: 'scaleTargetRef:', count: 4 },
                { title: 'Mínimo 2, máximo 5', body: 'El HPA nunca baja de 2 réplicas ni sube de 5.', find: 'minReplicas: 2', count: 2 },
                { title: 'Objetivo de 50 % de CPU', body: 'Utilization 50 significa 50 % del request de CPU de cada Pod.', find: 'metrics:', count: 7 },
            ],
            cmds: [
                'kubectl get hpa -n gitops-atlas',
                'kubectl top pods -n gitops-atlas',
                'kubectl run carga1 -n gitops-atlas --image=busybox:1.36 --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://gitops-atlas > /dev/null; done"',
                'kubectl get hpa -n gitops-atlas -w',
                'kubectl delete pod carga1 -n gitops-atlas',
            ],
        },
        'application.yml': {
            points: [
                { title: 'Repositorio, rama y ruta', body: 'Argo CD lee la carpeta k8s de la rama main del repositorio público.', find: 'repoURL', count: 3 },
                { title: 'Destino', body: 'Aplica los recursos en este clúster, en el namespace gitops-atlas.', find: 'destination:', count: 3 },
                { title: 'Automated Sync', body: 'Sincroniza solo. prune borra lo que se quite de Git y selfHeal revierte cambios manuales.', find: 'automated:', count: 3 },
                { title: 'Opciones de sincronización', body: 'CreateNamespace crea el namespace si no existe. RespectIgnoreDifferences respeta lo que se ignora.', find: 'CreateNamespace=true', count: 2 },
                { title: 'Réplicas del HPA', body: 'Argo CD no revierte las réplicas que cambia el HPA.', find: 'ignoreDifferences:', count: 5 },
            ],
            cmds: [
                'kubectl apply -f bootstrap/application.yml',
                'kubectl get application -n argocd',
                'kubectl describe application gitops-atlas -n argocd',
            ],
        },
    };

    const tabsBox = $('#m-tabs');
    const codeBox = $('#m-code');
    const fileLabel = $('#m-file');
    const copyButton = $('#m-copy');
    const pointsBox = $('#m-points');
    const cmdsBox = $('#m-cmds');
    const MANIFESTS = window.MANIFESTS || {};
    let currentFile = null;

    function highlight(lines, from, count) {
        lines.forEach((line, i) => line.classList.toggle('hl', i >= from && i < from + count));
        if (lines[from]) codeBox.scrollTop = Math.max(0, lines[from].offsetTop - 70);
    }

    function renderManifest(file) {
        currentFile = file;
        const yaml = MANIFESTS[file] || '';
        const info = MANIFEST_INFO[file];
        $$('.tab', tabsBox).forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.file === file)));
        fileLabel.textContent = file;

        codeBox.textContent = '';
        const rows = yaml.replace(/\n$/, '').split('\n');
        const lineEls = rows.map((text) => {
            const span = document.createElement('span');
            span.className = 'ln';
            span.textContent = text === '' ? ' ' : text;
            codeBox.appendChild(span);
            return span;
        });
        codeBox.scrollTop = 0;

        pointsBox.textContent = '';
        info.points.forEach((point, index) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'point';
            btn.setAttribute('aria-pressed', 'false');
            const strong = document.createElement('strong');
            strong.textContent = point.title;
            const span = document.createElement('span');
            span.textContent = point.body;
            btn.append(strong, span);
            btn.addEventListener('click', () => {
                $$('.point', pointsBox).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
                const from = rows.findIndex((row) => row.includes(point.find));
                highlight(lineEls, from < 0 ? 0 : from, point.count);
            });
            pointsBox.appendChild(btn);
            if (index === 0) btn.click();
        });

        cmdsBox.textContent = '';
        info.cmds.forEach((command) => {
            const row = document.createElement('div');
            row.className = 'cmd';
            const code = document.createElement('code');
            code.textContent = command;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-small';
            btn.textContent = 'Copiar';
            btn.addEventListener('click', () => copyText(command, btn));
            row.append(code, btn);
            cmdsBox.appendChild(row);
        });
    }

    if (tabsBox) {
        Object.keys(MANIFEST_INFO).forEach((file) => {
            const tab = document.createElement('button');
            tab.type = 'button';
            tab.className = 'tab';
            tab.setAttribute('role', 'tab');
            tab.dataset.file = file;
            tab.textContent = file;
            tab.addEventListener('click', () => renderManifest(file));
            tabsBox.appendChild(tab);
        });
        copyButton.addEventListener('click', () => copyText(MANIFESTS[currentFile] || '', copyButton));
        renderManifest('deployment.yml');
    }

    /* ---------- Simulador HPA ---------- */
    const REQUEST_M = 50;   // CPU pedida por Pod (millicores)
    const TARGET = 0.5;     // objetivo de utilización
    const MIN = 2;
    const MAX = 5;

    const loadInput = $('#load');
    const loadOut = $('#load-out');
    const replicasOut = $('#replicas');
    const simNote = $('#sim-note');
    const meterFill = $('#meter-fill');
    const meterText = $('#meter-text');
    const podsBox = $('#pods');

    const pods = [];
    for (let i = 0; i < MAX; i++) {
        const pod = document.createElement('div');
        pod.className = 'pod';
        pod.textContent = 'P' + (i + 1);
        podsBox.appendChild(pod);
        pods.push(pod);
    }

    function updateHpa() {
        const load = Number(loadInput.value);
        const raw = Math.ceil(load / (REQUEST_M * TARGET));
        const desired = Math.min(MAX, Math.max(MIN, raw));
        const util = (load / (desired * REQUEST_M)) * 100;

        loadOut.textContent = String(load);
        replicasOut.textContent = String(desired);
        meterFill.style.width = Math.min(util, 100).toFixed(0) + '%';
        meterText.textContent = `CPU por Pod: ${util.toFixed(0)} % (objetivo 50 %)`;

        pods.forEach((pod, i) => {
            pod.classList.toggle('on', i < desired);
            pod.classList.toggle('extra', i >= MIN && i < desired);
        });

        if (raw >= MAX && util > TARGET * 100) {
            simNote.textContent = 'Máximo de 5 réplicas: la CPU supera el objetivo y el HPA no puede añadir más.';
        } else if (desired === MAX) {
            simNote.textContent = 'Máximo de 5 réplicas alcanzado.';
        } else if (raw <= MIN) {
            simNote.textContent = 'Con poca carga el HPA se mantiene en el mínimo de 2 réplicas.';
        } else {
            simNote.textContent = `El HPA reparte la carga entre ${desired} Pods para quedar por debajo del 50 %.`;
        }
    }

    loadInput.addEventListener('input', updateHpa);
    $$('[data-load]').forEach((btn) => btn.addEventListener('click', () => {
        loadInput.value = btn.dataset.load;
        updateHpa();
    }));
    updateHpa();

    /* ---------- Rollback ---------- */
    const rbBad = $('#rb-bad');
    const rbRevert = $('#rb-revert');
    const rbReset = $('#rb-reset');
    const rbLog = $('#rb-log');
    const rbSync = $('#rb-sync');
    const rbHealth = $('#rb-health');
    const rbImage = $('#rb-image');
    const rbPods = $('#rb-pods');
    const rbNote = $('#rb-note');

    const COMMITS = [
        { hash: 'a1b2c3d', msg: 'feat: versión 1.0.0' },
        { hash: 'd4e5f6a', msg: 'feat: versión 1.1.0 (con error)' },
        { hash: 'g7h8i9b', msg: 'Revert "feat: versión 1.1.0"' },
    ];

    const STATES = [
        {
            commits: 1, health: 'Healthy', image: 'gitops-atlas:1.0.0', pods: '2/2 Ready',
            note: 'Estado inicial: Git y el clúster coinciden. Pulsa el paso 1 para subir una versión defectuosa.',
        },
        {
            commits: 2, health: 'Degraded', image: 'gitops-atlas:1.1.0', pods: '2 viejos Ready · 1 nuevo 0/1',
            note: 'El Pod nuevo no pasa su readiness probe, así que no recibe tráfico: los 2 Pods de la versión anterior siguen atendiendo a los usuarios. Tras agotar el plazo de progreso (10 min por defecto), Argo CD lo marca Degraded.',
        },
        {
            commits: 3, health: 'Healthy', image: 'gitops-atlas:1.0.0', pods: '2/2 Ready',
            note: 'git revert crea un commit nuevo que deshace el cambio. Argo CD lo detecta y sincroniza: el historial queda registrado y se puede auditar.',
        },
    ];

    let rbState = 0;

    function renderRollback() {
        const st = STATES[rbState];
        rbLog.textContent = '';
        COMMITS.slice(0, st.commits).reverse().forEach((c, i) => {
            const li = document.createElement('li');
            const hash = document.createElement('span');
            hash.className = 'hash';
            hash.textContent = c.hash;
            const msg = document.createElement('span');
            msg.textContent = c.msg;
            li.append(hash, msg);
            if (i === 0) {
                const head = document.createElement('span');
                head.className = 'head';
                head.textContent = 'HEAD';
                li.appendChild(head);
            }
            rbLog.appendChild(li);
        });
        rbSync.textContent = 'Synced';
        rbHealth.textContent = st.health;
        rbHealth.classList.toggle('bad', st.health === 'Degraded');
        rbImage.textContent = st.image;
        rbPods.textContent = st.pods;
        rbNote.textContent = st.note;
        rbBad.disabled = rbState !== 0;
        rbRevert.disabled = rbState !== 1;
    }

    rbBad.addEventListener('click', () => { rbState = 1; renderRollback(); });
    rbRevert.addEventListener('click', () => { rbState = 2; renderRollback(); });
    rbReset.addEventListener('click', () => { rbState = 0; renderRollback(); });
    renderRollback();

    /* ---------- HPA en el tiempo ---------- */
    // Modelo simplificado del HPA: revisa cada 15 s, sube de inmediato y baja
    // usando el máximo de las recomendaciones de los últimos 5 minutos.
    const TL = { total: 960, tick: 15, window: 300 };
    const tlSvg = $('#tl-svg');
    const tlPlay = $('#tl-play');
    const tlNote = $('#tl-note');

    const loadAt = (t) => (t < 120 ? 20 : t < 360 ? 140 : 20);
    const tlPoints = (() => {
        const pts = [];
        const recs = [];
        let current = MIN;
        for (let t = 0; t <= TL.total; t += TL.tick) {
            const load = loadAt(t);
            const rec = Math.min(MAX, Math.max(MIN, Math.ceil(load / (REQUEST_M * TARGET))));
            recs.push({ t, rec });
            const windowMax = Math.max(...recs.filter((r) => r.t > t - TL.window).map((r) => r.rec));
            if (rec > current) current = rec;
            else current = Math.min(current, windowMax);
            pts.push({ t, load, replicas: current });
        }
        return pts;
    })();

    const PLOT = { x0: 48, x1: 750, y0: 30, y1: 230 };
    const X = (t) => PLOT.x0 + (t / TL.total) * (PLOT.x1 - PLOT.x0);
    const YR = (v) => PLOT.y1 - (v / MAX) * (PLOT.y1 - PLOT.y0);
    const YL = (v) => PLOT.y1 - (v / 150) * (PLOT.y1 - PLOT.y0);
    const svgEl = (name, attrs, text) => {
        const el = document.createElementNS('http://www.w3.org/2000/svg', name);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        if (text !== undefined) el.textContent = text;
        return el;
    };

    let loadPath, repPath, headLine, loadDot, repDot;
    function buildTimeline() {
        for (let v = 0; v <= MAX; v++) {
            tlSvg.appendChild(svgEl('line', { class: 'grid', x1: PLOT.x0, x2: PLOT.x1, y1: YR(v), y2: YR(v) }));
            tlSvg.appendChild(svgEl('text', { class: 'axis', x: PLOT.x0 - 10, y: YR(v) + 3, 'text-anchor': 'end' }, String(v)));
            tlSvg.appendChild(svgEl('text', { class: 'axis', x: PLOT.x1 + 10, y: YR(v) + 3 }, String(v * 30) + 'm'));
        }
        for (let m = 0; m <= 16; m += 2) {
            tlSvg.appendChild(svgEl('text', { class: 'axis', x: X(m * 60), y: PLOT.y1 + 22, 'text-anchor': 'middle' }, m + ' min'));
        }
        loadPath = svgEl('path', { class: 'ln-load', d: '' });
        repPath = svgEl('path', { class: 'ln-rep', d: '' });
        headLine = svgEl('line', { class: 'head', y1: PLOT.y0, y2: PLOT.y1, x1: 0, x2: 0 });
        loadDot = svgEl('circle', { class: 'dot dot-load', r: 4 });
        repDot = svgEl('circle', { class: 'dot', r: 5 });
        [loadPath, repPath, headLine, loadDot, repDot].forEach((el) => tlSvg.appendChild(el));
    }

    function stepPath(points, yOf, key, t) {
        let d = '';
        points.filter((p) => p.t <= t).forEach((p, i) => {
            d += i === 0 ? `M${X(p.t)} ${yOf(p[key])}` : `H${X(p.t)}V${yOf(p[key])}`;
        });
        return d + `H${X(t)}`;
    }

    function tlNoteFor(t) {
        if (t < 120) return 'Carga baja (20m): el HPA se mantiene en el mínimo de 2 réplicas.';
        if (t < 360) return 'La carga sube a 140m: el HPA pasa a 5 réplicas en su siguiente revisión, que ocurre cada 15 segundos.';
        if (t < 645) return 'La carga ya bajó, pero el HPA sigue en 5 réplicas: espera la ventana de estabilización de 5 minutos.';
        return 'Pasados 5 minutos con una recomendación baja, el HPA vuelve a 2 réplicas.';
    }

    function renderTimeline(t) {
        const clamped = Math.min(TL.total, Math.max(0, t));
        const current = tlPoints.filter((p) => p.t <= clamped).pop();
        loadPath.setAttribute('d', stepPath(tlPoints, YL, 'load', clamped));
        repPath.setAttribute('d', stepPath(tlPoints, YR, 'replicas', clamped));
        headLine.setAttribute('x1', X(clamped));
        headLine.setAttribute('x2', X(clamped));
        loadDot.setAttribute('cx', X(clamped));
        loadDot.setAttribute('cy', YL(current.load));
        repDot.setAttribute('cx', X(clamped));
        repDot.setAttribute('cy', YR(current.replicas));
        const mm = Math.floor(clamped / 60);
        const ss = String(Math.floor(clamped % 60)).padStart(2, '0');
        tlNote.textContent = `${mm}:${ss} · ${current.replicas} réplicas · carga ${current.load}m. ${tlNoteFor(clamped)}`;
    }

    if (tlSvg) {
        buildTimeline();
        renderTimeline(TL.total);
        let raf = null;
        let startedAt = 0;
        let from = 0;
        const DURATION = 11000;

        const frame = (now) => {
            const t = from + ((now - startedAt) / DURATION) * TL.total;
            renderTimeline(t);
            if (t >= TL.total) {
                raf = null;
                tlPlay.textContent = 'Repetir';
                return;
            }
            raf = requestAnimationFrame(frame);
        };

        tlPlay.addEventListener('click', () => {
            if (raf) {
                cancelAnimationFrame(raf);
                raf = null;
                tlPlay.textContent = 'Reanudar';
                tlPlay.dataset.pausedAt = headLine.getAttribute('x1');
                return;
            }
            if (reduceMotion) {
                renderTimeline(TL.total);
                return;
            }
            const paused = tlPlay.textContent === 'Reanudar';
            from = paused ? ((Number(tlPlay.dataset.pausedAt) - PLOT.x0) / (PLOT.x1 - PLOT.x0)) * TL.total : 0;
            startedAt = performance.now();
            tlPlay.textContent = 'Pausar';
            renderTimeline(from);
            raf = requestAnimationFrame(frame);
        });
    }

    /* ---------- Comandos de la práctica ---------- */
    // win: 'A' (ventana principal) · 'B' (ventana para vigilar) · null (sin ventana, pasos en el navegador)
    // Cada bloque tiene cmds (comandos para copiar) o todo (pasos en el navegador, sin copiar).
    const CMD_PHASES = [
        {
            phase: '1 · Preparar el clúster',
            steps: [
                {
                    title: 'Abrir el clúster',
                    note: 'Playground de Kubernetes en Killercoda. En su terminal se pega con Ctrl+Shift+V.',
                    blocks: [
                        { win: null, todo: ['Abre killercoda.com/playgrounds/scenario/kubernetes, inicia sesión y pulsa Start.', 'Para la ventana B, pulsa + junto a la pestaña de la terminal y se abre otra.'] },
                        { win: 'A', cmds: ['kubectl get nodes', 'kubectl get pods -A'] },
                    ],
                },
                {
                    title: 'Metrics Server',
                    note: 'El HPA lo necesita para leer la CPU. El parche es necesario en los laboratorios.',
                    blocks: [
                        {
                            win: 'A', cmds: [
                                'kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml',
                                `kubectl patch deployment metrics-server -n kube-system --type='json' -p='[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'`,
                                'kubectl rollout status deployment metrics-server -n kube-system',
                            ],
                        },
                        { win: 'A', after: 'Espera unos 30 segundos antes de este.', cmds: ['kubectl top nodes'] },
                    ],
                },
                {
                    title: 'Instalar Argo CD',
                    note: 'Con --server-side, porque los CRD son demasiado grandes para el apply normal.',
                    blocks: [
                        {
                            win: 'A', cmds: [
                                'kubectl create namespace argocd',
                                'kubectl apply -n argocd --server-side --force-conflicts -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml',
                                'kubectl wait --for=condition=Ready pods --all -n argocd --timeout=300s',
                                'kubectl get pods -n argocd',
                            ],
                        },
                    ],
                },
                {
                    title: 'Abrir la interfaz de Argo CD',
                    note: 'Se pone en modo HTTP y se expone el puerto 80 en el NodePort 30443. Así no se repiten las redirecciones.',
                    blocks: [
                        {
                            win: 'A', cmds: [
                                `kubectl patch configmap argocd-cmd-params-cm -n argocd --type merge -p '{"data":{"server.insecure":"true"}}'`,
                                'kubectl rollout restart deployment argocd-server -n argocd',
                                'kubectl rollout status deployment argocd-server -n argocd',
                                `kubectl patch svc argocd-server -n argocd --type json -p '[{"op":"replace","path":"/spec/ports","value":[{"name":"http","port":80,"targetPort":8080,"nodePort":30443}]}]'`,
                                'kubectl get svc argocd-server -n argocd',
                            ],
                        },
                        { win: 'A', after: 'Contraseña del usuario admin:', cmds: ['kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d; echo'] },
                        { win: null, todo: ['Menú Traffic / Ports de Killercoda → puerto 30443. La dirección debe empezar con http://.', 'Entra con admin y esa contraseña.'] },
                    ],
                },
            ],
        },
        {
            phase: '2 · Desplegar desde Git',
            steps: [
                {
                    title: 'Crear la Application',
                    note: 'Argo CD descarga el repositorio y crea todo en el namespace gitops-atlas.',
                    blocks: [
                        { win: 'A', cmds: ['kubectl apply -f https://raw.githubusercontent.com/Jordy-Aguilar/argocd-gitops-atlas/main/bootstrap/application.yml', 'kubectl get application -n argocd'] },
                        { win: null, todo: ['En Argo CD entra a la tarjeta gitops-atlas. Debe quedar Healthy y Synced.'] },
                    ],
                },
                {
                    title: 'Verificar los recursos y la página',
                    blocks: [
                        { win: 'A', cmds: ['kubectl get all,hpa,cm -n gitops-atlas'] },
                        { win: null, todo: ['Traffic / Ports → puerto 30080. Debe cargar la página.'] },
                    ],
                },
            ],
        },
        {
            phase: '3 · Escalar con carga',
            steps: [
                {
                    title: 'Generar carga y ver subir el HPA',
                    note: 'Primero la ventana B, para ver el cambio en vivo. La CPU debe pasar del 50 %: espera de 1 a 3 minutos.',
                    blocks: [
                        { win: 'B', cmds: ['kubectl get hpa -n gitops-atlas -w'] },
                        {
                            win: 'A', cmds: [
                                'kubectl run carga -n gitops-atlas --image=busybox:1.36 --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://gitops-atlas > /dev/null; done"',
                                'kubectl run carga2 -n gitops-atlas --image=busybox:1.36 --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://gitops-atlas > /dev/null; done"',
                                'kubectl run carga3 -n gitops-atlas --image=busybox:1.36 --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://gitops-atlas > /dev/null; done"',
                            ],
                        },
                        { win: 'A', after: 'Cuando las réplicas pasen de 2:', cmds: ['kubectl get pods -n gitops-atlas'] },
                    ],
                },
                {
                    title: 'Quitar la carga y ver bajar el HPA',
                    note: 'El HPA espera unos 5 minutos antes de bajar a 2 réplicas. Es normal.',
                    blocks: [
                        { win: 'A', cmds: ['kubectl delete pod carga carga2 carga3 -n gitops-atlas --force'] },
                        { win: 'B', todo: ['Mira la ventana B hasta que REPLICAS diga 2.'] },
                        { win: 'A', after: 'Para confirmar:', cmds: ['kubectl get hpa -n gitops-atlas'] },
                    ],
                },
            ],
        },
        {
            phase: '4 · GitOps en acción',
            steps: [
                {
                    title: 'Cambio por commit',
                    note: 'Se edita en GitHub, sin tocar el clúster.',
                    blocks: [
                        {
                            win: null, todo: [
                                'GitHub → k8s/hpa.yml → lápiz (Edit this file).',
                                'Cambia maxReplicas: 5 por maxReplicas: 6.',
                                'Commit changes → mensaje «Subir maxReplicas del HPA a 6» → Commit directly to the main branch.',
                                'En Argo CD pulsa REFRESH (arriba, a la derecha de DELETE). Debe mostrar el hash nuevo y Synced.',
                            ],
                        },
                        { win: 'A', cmds: ['kubectl get hpa -n gitops-atlas'] },
                    ],
                },
                {
                    title: 'Rollback con otro commit',
                    note: 'GitHub no ofrece Revert en commits directos. Con Automated Sync el rollback es un commit.',
                    blocks: [
                        {
                            win: null, todo: [
                                'Vuelve a editar k8s/hpa.yml: maxReplicas: 6 por maxReplicas: 5.',
                                'Mensaje «Revertir maxReplicas del HPA a 5» → commit directo a main.',
                                'En Argo CD: REFRESH y, si quieres la captura, HISTORY AND ROLLBACK.',
                            ],
                        },
                        { win: 'A', cmds: ['kubectl get hpa -n gitops-atlas'] },
                    ],
                },
                {
                    title: 'Self-heal',
                    note: 'Cambia el clúster a mano y Argo CD lo corrige. Una sola línea: muestra el 10 y luego el 5.',
                    blocks: [
                        {
                            win: 'A', cmds: [
                                `kubectl patch hpa gitops-atlas -n gitops-atlas --type merge -p '{"spec":{"maxReplicas":10}}'; kubectl get hpa -n gitops-atlas; echo "--- esperando a Argo CD ---"; sleep 20; kubectl get hpa -n gitops-atlas`,
                            ],
                        },
                    ],
                },
            ],
        },
    ];

    // Problemas que aparecieron en la práctica y cómo salir de ellos.
    const CMD_FAILS = [
        {
            q: 'La interfaz de Argo CD da ERR_TOO_MANY_REDIRECTS',
            a: 'Argo CD fuerza HTTPS y el proxy ya le habla por HTTP. Aplica el modo HTTP y expón el puerto 80. Abre la dirección con http:// y, si sigue igual, usa una ventana de incógnito.',
            cmds: [
                `kubectl patch configmap argocd-cmd-params-cm -n argocd --type merge -p '{"data":{"server.insecure":"true"}}'`,
                'kubectl rollout restart deployment argocd-server -n argocd',
                `kubectl patch svc argocd-server -n argocd --type json -p '[{"op":"replace","path":"/spec/ports","value":[{"name":"http","port":80,"targetPort":8080,"nodePort":30443}]}]'`,
            ],
        },
        {
            q: 'La terminal se borró o dice «Reconectando»',
            a: 'Es del playground, no del clúster: los recursos siguen ahí. Comprueba y sigue desde el paso en que estabas. Si dice que no existe el namespace, la sesión expiró y hay que rehacer desde Metrics Server.',
            cmds: ['kubectl get pods -n argocd', 'kubectl get application -n argocd'],
        },
        {
            q: 'La página de Argo CD no carga por el NodePort',
            a: 'Usa un port-forward en segundo plano y abre el puerto 8080 en Traffic / Ports. Si la terminal se reconecta, el port-forward se corta: vuelve a pegar el comando.',
            cmds: [
                'nohup kubectl port-forward --address 0.0.0.0 svc/argocd-server -n argocd 8080:80 > /tmp/pf.log 2>&1 &',
                'sleep 3; curl -sI http://localhost:8080 | head -3',
            ],
        },
        {
            q: 'Olvidé la contraseña de admin',
            a: 'Se guarda en un Secret del clúster.',
            cmds: ['kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d; echo'],
        },
        {
            q: 'kubectl top o el HPA muestran <unknown>',
            a: 'Metrics Server aún no tiene datos. Espera 1 o 2 minutos. Si sigue, revisa que esté Running y que tenga el parche --kubelet-insecure-tls.',
            cmds: ['kubectl get pods -n kube-system | grep metrics-server', 'kubectl top pods -n gitops-atlas'],
        },
        {
            q: 'El HPA no sube de 2 réplicas',
            a: 'Falta carga o tiempo. Comprueba que los Pods de carga estén Running y espera de 1 a 3 minutos.',
            cmds: ['kubectl get pods -n gitops-atlas', 'kubectl top pods -n gitops-atlas'],
        },
        {
            q: 'La Application sigue OutOfSync después del commit',
            a: 'Argo CD revisa el repositorio cada 3 minutos. Pulsa REFRESH en la aplicación. Si hay un error, aparece en la descripción.',
            cmds: ['kubectl describe application gitops-atlas -n argocd | tail -30'],
        },
        {
            q: 'Un Pod queda en Pending o ImagePullBackOff',
            a: 'Está descargando la imagen de nginx o el nodo está justo de recursos. Espera un minuto y mira los eventos.',
            cmds: ['kubectl get pods -n gitops-atlas', 'kubectl describe pod -n gitops-atlas | tail -20'],
        },
        {
            q: 'kubectl apply dice «metadata.annotations: Too long»',
            a: 'Faltó --server-side en la instalación de Argo CD. Repite el apply con esa opción.',
            cmds: ['kubectl apply -n argocd --server-side --force-conflicts -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml'],
        },
        {
            q: 'GitHub no muestra el botón Revert',
            a: 'Solo aparece en Pull Requests fusionados. Para volver atrás, edita el archivo y haz otro commit con el valor anterior.',
            cmds: [],
        },
        {
            q: 'Quedaron los Pods de carga corriendo',
            a: 'Bórralos. Si dicen que no existen, ya estaban borrados.',
            cmds: ['kubectl delete pod carga carga2 carga3 -n gitops-atlas --force'],
        },
    ];

    const cmdList = $('#cmd-list');
    const cmdProgress = $('#cmd-progress');
    const cmdFill = $('#cmd-fill');
    const CMD_KEY = 'gitops-atlas:comandos';
    const readDone = () => {
        try { return new Set(JSON.parse(localStorage.getItem(CMD_KEY) || '[]')); } catch (e) { return new Set(); }
    };
    const writeDone = (set) => {
        try { localStorage.setItem(CMD_KEY, JSON.stringify([...set])); } catch (e) { /* sin almacenamiento */ }
    };

    function cmdLine(command) {
        const line = document.createElement('div');
        line.className = 'cmd';
        const code = document.createElement('code');
        code.textContent = command;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-small';
        btn.textContent = 'Copiar';
        btn.addEventListener('click', () => copyText(command, btn));
        line.append(code, btn);
        return line;
    }

    function cmdBlock(block) {
        const wrap = document.createElement('div');
        wrap.className = 'cblock';
        if (block.win) {
            const head = document.createElement('div');
            head.className = 'chead';
            const tag = document.createElement('span');
            tag.className = 'win win-' + block.win.toLowerCase();
            tag.textContent = 'Ventana ' + block.win;
            head.appendChild(tag);
            if (block.after) {
                const hint = document.createElement('span');
                hint.className = 'chint';
                hint.textContent = block.after;
                head.appendChild(hint);
            }
            if (block.cmds && block.cmds.length > 1) {
                const all = document.createElement('button');
                all.type = 'button';
                all.className = 'btn btn-small';
                all.textContent = 'Copiar todo';
                all.addEventListener('click', () => copyText(block.cmds.join('\n'), all));
                head.appendChild(all);
            }
            wrap.appendChild(head);
        }
        if (block.cmds) block.cmds.forEach((c) => wrap.appendChild(cmdLine(c)));
        if (block.todo) {
            const ul = document.createElement('ul');
            ul.className = 'ctodo';
            block.todo.forEach((t) => {
                const li = document.createElement('li');
                li.textContent = t;
                ul.appendChild(li);
            });
            wrap.appendChild(ul);
        }
        return wrap;
    }

    if (cmdList) {
        const done = readDone();
        const boxes = [];
        const total = CMD_PHASES.reduce((n, g) => n + g.steps.length, 0);

        const refresh = () => {
            boxes.forEach(({ id, box, row }) => {
                const on = done.has(id);
                box.setAttribute('aria-checked', String(on));
                row.classList.toggle('done', on);
            });
            const count = boxes.filter(({ id }) => done.has(id)).length;
            cmdProgress.textContent = `${count} de ${total} pasos`;
            cmdFill.style.width = ((count / total) * 100).toFixed(0) + '%';
        };

        let n = 0;
        CMD_PHASES.forEach((group, gi) => {
            const section = document.createElement('div');
            section.className = 'g-phase';
            const cap = document.createElement('span');
            cap.className = 'caption';
            cap.textContent = group.phase;
            section.appendChild(cap);

            group.steps.forEach((step, si) => {
                n += 1;
                const id = `${gi}-${si}`;
                const row = document.createElement('div');
                row.className = 'gstep';

                const box = document.createElement('button');
                box.type = 'button';
                box.className = 'gcheck';
                box.setAttribute('role', 'checkbox');
                box.setAttribute('aria-label', 'Marcar como hecho: ' + step.title);
                box.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
                box.addEventListener('click', () => {
                    if (done.has(id)) done.delete(id); else done.add(id);
                    writeDone(done);
                    refresh();
                });

                const body = document.createElement('div');
                body.className = 'gbody';
                const h = document.createElement('h3');
                h.textContent = `${n}. ${step.title}`;
                body.appendChild(h);
                if (step.note) {
                    const p = document.createElement('p');
                    p.textContent = step.note;
                    body.appendChild(p);
                }
                const cmds = document.createElement('div');
                cmds.className = 'gcmds';
                step.blocks.forEach((b) => cmds.appendChild(cmdBlock(b)));
                body.appendChild(cmds);

                row.append(box, body);
                section.appendChild(row);
                boxes.push({ id, box, row });
            });
            cmdList.appendChild(section);
        });

        $('#cmd-reset').addEventListener('click', () => {
            done.clear();
            writeDone(done);
            refresh();
        });
        refresh();
    }

    const failList = $('#fail-list');
    if (failList) {
        CMD_FAILS.forEach((f) => {
            const d = document.createElement('details');
            const s = document.createElement('summary');
            s.textContent = f.q;
            const box = document.createElement('div');
            box.className = 'fail-body';
            const p = document.createElement('p');
            p.textContent = f.a;
            box.appendChild(p);
            if (f.cmds.length) {
                const wrap = document.createElement('div');
                wrap.className = 'cblock';
                f.cmds.forEach((c) => wrap.appendChild(cmdLine(c)));
                box.appendChild(wrap);
            }
            d.append(s, box);
            failList.appendChild(d);
        });
    }

    /* ---------- Repaso (quiz) ---------- */
    const QUIZ = [
        {
            q: '¿Cuál es la fuente de verdad en GitOps?',
            options: ['El repositorio Git', 'El clúster de Kubernetes', 'El panel de Argo CD', 'La imagen de Docker'],
            answer: 0,
            why: 'En GitOps el estado deseado vive en Git. Argo CD hace que el clúster coincida con él.',
        },
        {
            q: '¿Qué hace selfHeal en la sincronización automática?',
            options: ['Borra los recursos que se quitan de Git', 'Revierte los cambios manuales hechos en el clúster', 'Reinicia los Pods cada hora', 'Crea el namespace si no existe'],
            answer: 1,
            why: 'selfHeal devuelve el clúster al estado de Git cuando alguien lo cambia a mano. Borrar lo que se quita de Git es prune, y crear el namespace es CreateNamespace.',
        },
        {
            q: 'Con requests de CPU de 50m y objetivo del 50 %, ¿cuánta CPU por Pod equivale al objetivo del HPA?',
            options: ['50m', '25m', '100m', '500m'],
            answer: 1,
            why: 'El porcentaje se calcula sobre el request: el 50 % de 50m son 25m por Pod.',
        },
        {
            q: '¿Para qué necesita el HPA el Metrics Server?',
            options: ['Para descargar imágenes', 'Para leer el uso de CPU de los Pods', 'Para crear Services', 'Para sincronizar con Git'],
            answer: 1,
            why: 'Metrics Server mide CPU y memoria. Sin esos datos, el HPA no puede calcular la utilización.',
        },
        {
            q: 'Un Service NodePort tiene port 80, targetPort http y nodePort 30080. ¿Por qué puerto entras desde fuera del clúster?',
            options: ['80', '8080', '30080', '443'],
            answer: 2,
            why: 'El nodePort es el puerto que se abre en el nodo. El port 80 es el del Service dentro del clúster.',
        },
        {
            q: 'Con Automated Sync activo, ¿cómo vuelves a la versión anterior en GitOps?',
            options: ['Con argocd app rollback', 'Con kubectl delete pod', 'Con git revert y dejando que Argo CD sincronice', 'Reiniciando el clúster'],
            answer: 2,
            why: 'Con Automated Sync, Argo CD no permite argocd app rollback. La vuelta atrás se hace en Git con git revert.',
        },
        {
            q: '¿Para qué sirve ignoreDifferences sobre /spec/replicas?',
            options: ['Para que Argo CD no revierta las réplicas que cambia el HPA', 'Para fijar siempre 2 réplicas', 'Para acelerar la sincronización', 'Para ocultar la Application'],
            answer: 0,
            why: 'El HPA cambia las réplicas del Deployment. Sin esta regla, Argo CD las volvería a poner en el valor de Git.',
        },
    ];

    const quizBox = $('#quiz');
    if (quizBox) {
        let index = 0;
        let score = 0;
        const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

        const renderQuestion = () => {
            const item = QUIZ[index];
            quizBox.textContent = '';
            const card = document.createElement('div');
            card.className = 'q-card';
            const cap = document.createElement('span');
            cap.className = 'caption';
            cap.textContent = `Pregunta ${index + 1} de ${QUIZ.length}`;
            const h = document.createElement('h3');
            h.textContent = item.q;
            const list = document.createElement('div');
            const explain = document.createElement('p');
            explain.className = 'q-explain';
            const actions = document.createElement('div');
            actions.className = 'q-actions';

            const options = shuffle(item.options.map((text, i) => ({ text, ok: i === item.answer })));
            const buttons = options.map((opt) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'q-opt';
                btn.textContent = opt.text;
                btn.addEventListener('click', () => {
                    buttons.forEach((b, i) => {
                        b.disabled = true;
                        if (options[i].ok) b.classList.add('correct');
                    });
                    if (opt.ok) score += 1; else btn.classList.add('wrong');
                    explain.textContent = (opt.ok ? 'Correcto. ' : 'No es esa. ') + item.why;
                    const next = document.createElement('button');
                    next.type = 'button';
                    next.className = 'btn btn-violet';
                    next.textContent = index === QUIZ.length - 1 ? 'Ver resultado' : 'Siguiente';
                    next.addEventListener('click', () => {
                        index += 1;
                        if (index < QUIZ.length) renderQuestion(); else renderResult();
                    });
                    actions.appendChild(next);
                    next.focus();
                });
                list.appendChild(btn);
                return btn;
            });

            card.append(cap, h, list, explain, actions);
            quizBox.appendChild(card);
        };

        const renderResult = () => {
            quizBox.textContent = '';
            const card = document.createElement('div');
            card.className = 'q-card';
            const cap = document.createElement('span');
            cap.className = 'caption';
            cap.textContent = 'Resultado';
            const big = document.createElement('div');
            big.className = 'q-score';
            big.textContent = `${score}/${QUIZ.length}`;
            const msg = document.createElement('p');
            msg.className = 'q-explain';
            msg.textContent = score === QUIZ.length
                ? 'Perfecto. Dominas el flujo, el HPA y la vuelta atrás.'
                : score >= 5
                    ? 'Muy bien. Repasa las preguntas que fallaste en la guía y vuelve a intentarlo.'
                    : 'Repasa las secciones Flujo, Escalado y Rollback, y vuelve a intentarlo.';
            const actions = document.createElement('div');
            actions.className = 'q-actions';
            const again = document.createElement('button');
            again.type = 'button';
            again.className = 'btn btn-violet';
            again.textContent = 'Reintentar';
            again.addEventListener('click', () => { index = 0; score = 0; renderQuestion(); });
            actions.appendChild(again);
            card.append(cap, big, msg, actions);
            quizBox.appendChild(card);
        };

        renderQuestion();
    }

    /* ---------- Profundidad en la portada ---------- */
    const heroEl = $('#inicio');
    if (heroEl && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
        heroEl.addEventListener('pointermove', (event) => {
            const r = heroEl.getBoundingClientRect();
            heroEl.style.setProperty('--px', (((event.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
            heroEl.style.setProperty('--py', (((event.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
        });
        heroEl.addEventListener('pointerleave', () => {
            heroEl.style.setProperty('--px', '0');
            heroEl.style.setProperty('--py', '0');
        });
    }

})();
