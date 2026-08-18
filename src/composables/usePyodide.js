import { reactive } from 'vue'

const RUN_TIMEOUT_MS = 5000

const state = reactive({
  status: 'idle', // idle | loading | ready | error
  error: null,
})

let worker = null
let readyPromise = null
let pendingRun = null // { resolve, reject, timeoutId }

function spawnWorker() {
  worker = new Worker(new URL('../workers/python.worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = onWorkerMessage
  worker.onerror = (err) => {
    state.status = 'error'
    state.error = err.message || 'Worker crashed.'
    if (pendingRun) {
      failPending(new Error('The Python runtime crashed unexpectedly.'))
    }
  }
}

function onWorkerMessage(event) {
  const { type, payload } = event.data || {}
  if (type === 'ready') {
    state.status = 'ready'
    state.error = null
  } else if (type === 'error') {
    state.status = pendingRun ? state.status : 'error'
    if (pendingRun) {
      failPending(new Error(payload?.message || 'Python execution failed.'))
    } else {
      state.error = payload?.message || 'Failed to initialize.'
      state.status = 'error'
    }
  } else if (type === 'result') {
    if (pendingRun) {
      clearTimeout(pendingRun.timeoutId)
      const resolve = pendingRun.resolve
      pendingRun = null
      resolve(payload)
    }
  } else if (type === 'progress') {
    if (pendingRun && pendingRun.onProgress) {
      pendingRun.onProgress(payload)
    }
  }
}

function failPending(err) {
  if (!pendingRun) return
  clearTimeout(pendingRun.timeoutId)
  const reject = pendingRun.reject
  pendingRun = null
  reject(err)
}

async function respawn() {
  if (worker) {
    worker.terminate()
  }
  state.status = 'loading'
  readyPromise = null
  spawnWorker()
  return preload()
}

function preload() {
  if (readyPromise) return readyPromise
  if (!worker) spawnWorker()
  state.status = 'loading'
  readyPromise = new Promise((resolve) => {
    const check = (event) => {
      if (event.data?.type === 'ready') {
        worker.removeEventListener('message', check)
        resolve()
      }
    }
    worker.addEventListener('message', check)
    worker.postMessage({ type: 'init' })
  })
  return readyPromise
}

async function run(source, tests, scaling, onProgress) {
  await preload()
  if (state.status === 'error') {
    await respawn()
  }

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(async () => {
      const timeoutErr = new Error(
        "That ran forever — check whether your loop can end."
      )
      timeoutErr.isTimeout = true
      failPending(timeoutErr)
      await respawn()
    }, RUN_TIMEOUT_MS)

    pendingRun = { resolve, reject, timeoutId, onProgress }
    worker.postMessage({ type: 'run', payload: { source, tests, scaling } })
  })
}

export function usePyodide() {
  return { state, preload, run }
}
