const canvas = document.getElementById("canvas")
const ctx = canvas.getContext("2d")

const typeSelect = document.getElementById("tileType")
const varsBox = document.getElementById("vars")

const exportBtn = document.getElementById("export")
const importBtn = document.getElementById("import")
const clearBtn = document.getElementById("clear")

// -------------------- SAFETY CHECKS --------------------
if (!canvas || !ctx) throw new Error("Canvas not found")
if (!typeSelect || !varsBox) throw new Error("UI elements missing")

// -------------------- RESIZE --------------------
function resize() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
}
window.addEventListener("resize", resize)
resize()

// -------------------- CONFIG --------------------
const BASE_TILE = 40
const GRID = 50

let zoom = 1
let offsetX = 0
let offsetY = 0

let dragging = false
let dragStartX = 0
let dragStartY = 0

let selected = null

const TILE_TYPES = {
  0: { color: null },
  1: { color: "blue" },
  2: { color: "red" },
  3: { color: "purple" },
  4: { color: "pink" }
}

// -------------------- MAP --------------------
const SAVE_KEY = "tileEditorMap_v1"

function createEmptyMap() {
  const m = []
  for (let y = 0; y < GRID; y++) {
    m[y] = []
    for (let x = 0; x < GRID; x++) {
      m[y][x] = [0, ""]
    }
  }
  return m
}

function loadMapFromData(data) {
  if (!Array.isArray(data)) return createEmptyMap()

  for (let y = 0; y < GRID; y++) {
    if (!Array.isArray(data[y])) data[y] = []

    for (let x = 0; x < GRID; x++) {
      if (!Array.isArray(data[y][x])) {
        data[y][x] = [0, ""]
      }
      if (typeof data[y][x][1] !== "string") {
        data[y][x][1] = ""
      }
    }
  }

  return data
}

let map = createEmptyMap()

try {
  const saved = localStorage.getItem(SAVE_KEY)
  if (saved) map = loadMapFromData(JSON.parse(saved))
} catch {
  map = createEmptyMap()
}

function saveMap() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(map))
}

// -------------------- DRAW --------------------
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  const TILE = BASE_TILE * zoom

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const tile = map[y][x]
      const type = TILE_TYPES[tile[0]]

      const px = x * TILE + offsetX
      const py = y * TILE + offsetY

      if (type?.color) {
        ctx.fillStyle = type.color
        ctx.fillRect(px, py, TILE, TILE)
      }

      ctx.strokeStyle = "#444"
      ctx.strokeRect(px, py, TILE, TILE)
    }
  }

  if (selected) {
    ctx.strokeStyle = "yellow"
    ctx.lineWidth = 3
    ctx.strokeRect(
      selected.x * TILE + offsetX,
      selected.y * TILE + offsetY,
      TILE,
      TILE
    )
    ctx.lineWidth = 1
  }

  requestAnimationFrame(draw)
}

draw()

// -------------------- HELPERS --------------------
function getMouse(e) {
  const rect = canvas.getBoundingClientRect()
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  }
}

function screenToGrid(mx, my) {
  const TILE = BASE_TILE * zoom
  return {
    x: Math.floor((mx - offsetX) / TILE),
    y: Math.floor((my - offsetY) / TILE)
  }
}

// -------------------- INPUT --------------------
canvas.addEventListener("contextmenu", e => e.preventDefault())

canvas.addEventListener("mousedown", e => {
  dragging = true
  const m = getMouse(e)
  dragStartX = m.x
  dragStartY = m.y
})

canvas.addEventListener("mouseup", () => {
  dragging = false
})

canvas.addEventListener("mousemove", e => {
  if (!dragging) return

  const m = getMouse(e)

  offsetX += m.x - dragStartX
  offsetY += m.y - dragStartY

  dragStartX = m.x
  dragStartY = m.y
})

// -------------------- ZOOM --------------------
canvas.addEventListener(
  "wheel",
  e => {
    e.preventDefault()

    const zoomFactor = 1.1
    const oldZoom = zoom

    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top

    const worldX = (mx - offsetX) / oldZoom
    const worldY = (my - offsetY) / oldZoom

    zoom *= e.deltaY < 0 ? zoomFactor : 1 / zoomFactor
    zoom = Math.max(0.2, Math.min(5, zoom))

    offsetX = mx - worldX * zoom
    offsetY = my - worldY * zoom
  },
  { passive: false }
)

// -------------------- CLICK --------------------
canvas.addEventListener("click", e => {
  const m = getMouse(e)
  const { x, y } = screenToGrid(m.x, m.y)

  if (x < 0 || y < 0 || x >= GRID || y >= GRID) return

  selected = { x, y }

  const tile = map[y][x]
  typeSelect.value = tile[0]
  varsBox.value = tile[1]
})

// -------------------- EDIT --------------------
typeSelect.addEventListener("change", () => {
  if (!selected) return
  map[selected.y][selected.x][0] = Number(typeSelect.value)
  saveMap()
})

varsBox.addEventListener("input", () => {
  if (!selected) return
  map[selected.y][selected.x][1] = varsBox.value
  saveMap()
})

// -------------------- EXPORT --------------------
exportBtn?.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(map, null, 2)], {
    type: "application/json"
  })

  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")

  a.href = url
  a.download = "tilemap.json"
  a.click()

  URL.revokeObjectURL(url)
})

// -------------------- IMPORT --------------------
importBtn?.addEventListener("click", () => {
  const input = document.createElement("input")
  input.type = "file"
  input.accept = ".json"

  input.onchange = e => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()

    reader.onload = event => {
      try {
        map = loadMapFromData(JSON.parse(event.target.result))
        saveMap()
      } catch {
        alert("Invalid JSON file")
      }
    }

    reader.readAsText(file)
  }

  input.click()
})

// -------------------- CLEAR --------------------
clearBtn?.addEventListener("click", () => {
  if (!confirm("Clear entire map?")) return
  map = createEmptyMap()
  saveMap()
})