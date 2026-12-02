// Regenera los archivos derivados del proyecto. Uso: node scripts/build.js
//
// 1) web/manifests.js: copia de los manifiestos para mostrarlos en la sección "Manifiestos".
// 2) k8s/configmap.yml: contenido de la web (web/*) para montarlo en nginx.
//
// Ejecútalo cada vez que cambies archivos de web/ o manifiestos de k8s/ y bootstrap/.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const clean = (text) => text.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n*$/, '\n');

// 1) manifests.js
const shown = {
    'deployment.yml': 'k8s/deployment.yml',
    'service.yml': 'k8s/service.yml',
    'hpa.yml': 'k8s/hpa.yml',
    'application.yml': 'bootstrap/application.yml',
};
let js = '// Generado por scripts/build.js. No editar a mano.\nwindow.MANIFESTS = {\n';
js += Object.entries(shown)
    .map(([name, file]) => `  ${JSON.stringify(name)}: ${JSON.stringify(clean(read(file)))}`)
    .join(',\n');
js += '\n};\n';
fs.writeFileSync(path.join(root, 'web/manifests.js'), js);

// 2) configmap.yml
const webFiles = ['index.html', 'styles.css', 'script.js', 'manifests.js'];
let yaml = [
    'apiVersion: v1',
    'kind: ConfigMap',
    'metadata:',
    '  name: gitops-atlas-web',
    '  namespace: gitops-atlas',
    '  labels:',
    '    app: gitops-atlas',
    'data:',
    '',
].join('\n');
for (const name of webFiles) {
    const lines = clean(read('web/' + name)).split('\n').slice(0, -1);
    yaml += `  ${name}: |\n` + lines.map((l) => (l === '' ? '' : '    ' + l)).join('\n') + '\n';
}
fs.writeFileSync(path.join(root, 'k8s/configmap.yml'), yaml);

console.log('web/manifests.js y k8s/configmap.yml regenerados.');
