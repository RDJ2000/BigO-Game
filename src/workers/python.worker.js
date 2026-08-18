import runtimeSrc from '../python/runtime.py?raw'
import harnessSrc from '../python/harness.py?raw'

const PYODIDE_VERSION = '0.26.4'
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`

let pyodideReadyPromise = null

async function loadPyodideRuntime() {
  const { loadPyodide } = await import(/* @vite-ignore */ `${PYODIDE_CDN}pyodide.mjs`)
  const pyodide = await loadPyodide({ indexURL: PYODIDE_CDN })

  pyodide.FS.mkdirTree('/home/pyodide/bigo')
  pyodide.FS.writeFile('/home/pyodide/bigo/runtime.py', runtimeSrc)
  pyodide.FS.writeFile('/home/pyodide/bigo/harness.py', harnessSrc)
  pyodide.runPython(`
import sys
if '/home/pyodide/bigo' not in sys.path:
    sys.path.insert(0, '/home/pyodide/bigo')
import harness
import importlib
importlib.reload(harness)
`)
  return pyodide
}

function getPyodide() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = loadPyodideRuntime()
  }
  return pyodideReadyPromise
}

async function handleInit() {
  try {
    await getPyodide()
    self.postMessage({ type: 'ready' })
  } catch (err) {
    self.postMessage({
      type: 'error',
      payload: { message: 'Failed to initialize Python runtime.', traceback: String(err && err.stack ? err.stack : err) },
    })
  }
}

async function handleRun(payload) {
  const { source, tests, scaling } = payload
  try {
    const pyodide = await getPyodide()

    self.postMessage({ type: 'progress', payload: { stage: 'tests', pct: 10 } })

    const execute = pyodide.runPython('harness.execute')
    const resultJson = execute(source, JSON.stringify(tests), JSON.stringify(scaling))

    self.postMessage({ type: 'progress', payload: { stage: 'scaling', pct: 90 } })

    const result = JSON.parse(resultJson)
    self.postMessage({ type: 'result', payload: result })
  } catch (err) {
    const message = err && err.message ? err.message : String(err)
    self.postMessage({
      type: 'error',
      payload: { message, traceback: String(err && err.stack ? err.stack : err) },
    })
  }
}

self.onmessage = async (event) => {
  const { type, payload } = event.data || {}
  if (type === 'init') {
    await handleInit()
  } else if (type === 'run') {
    await handleRun(payload)
  }
}
