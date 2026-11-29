// The build's browser targets (see _scripts/minimizers.js) include engines
// without these: Android WebViews before Chrome 120 and iOS 15.x WebKit (Safari 15.6).
// Import this before any other module.

if (typeof AbortSignal.any !== 'function') {
  // Sources hold the combined signal strongly until one of them aborts. Unlike
  // the native version, a combined signal can then outlive its last other
  // reference, but its abort can never be lost while a request still waits.
  AbortSignal.any = function any(sources) {
    const controller = new AbortController()
    sources = Array.from(sources)
    const aborted = sources.find(source => source.aborted)
    if (aborted) {
      controller.abort(aborted.reason)
      return controller.signal
    }
    const listeners = sources.map(source => [source, () => {
      for (const [other, listener] of listeners) other.removeEventListener('abort', listener)
      controller.abort(source.reason)
    }])
    for (const [source, listener] of listeners) source.addEventListener('abort', listener)
    return controller.signal
  }
}

if (typeof AbortSignal.timeout !== 'function') {
  AbortSignal.timeout = function timeout(milliseconds) {
    const controller = new AbortController()
    const delay = Number(milliseconds)
    setTimeout(() => {
      try {
        controller.abort(new DOMException('The operation timed out.', 'TimeoutError'))
      } catch {
        controller.abort()
      }
    }, Number.isFinite(delay) && delay > 0 ? delay : 0)
    return controller.signal
  }
}

if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.prototype.throwIfAborted !== 'function') {
  AbortSignal.prototype.throwIfAborted = function throwIfAborted() {
    if (this.aborted) {
      throw this.reason !== undefined ? this.reason : new DOMException('The operation was aborted.', 'AbortError')
    }
  }
}

if (typeof URLSearchParams !== 'undefined' && !('size' in URLSearchParams.prototype)) {
  Object.defineProperty(URLSearchParams.prototype, 'size', {
    get() {
      let count = 0
      for (const _ of this) count++
      return count
    },
    enumerable: true,
    configurable: true
  })
}

if (typeof Promise.withResolvers !== 'function') {
  Promise.withResolvers = function withResolvers() {
    let resolve
    let reject
    const promise = new this((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve, reject }
  }
}

if (typeof URL.canParse !== 'function') {
  URL.canParse = function canParse(url, base) {
    try {
      // eslint-disable-next-line no-new
      new URL(url, base)
      return true
    } catch {
      return false
    }
  }
}

if (typeof URL.parse !== 'function') {
  URL.parse = function parse(url, base) {
    try {
      return new URL(url, base)
    } catch {
      return null
    }
  }
}

if (typeof Object.hasOwn !== 'function') {
  Object.hasOwn = function hasOwn(object, property) {
    if (object == null) throw new TypeError('Cannot convert undefined or null to object')
    return Object.prototype.hasOwnProperty.call(Object(object), property)
  }
}

if (typeof Object.groupBy !== 'function') {
  Object.groupBy = function groupBy(items, callbackFn) {
    const result = Object.create(null)
    let index = 0
    for (const item of items) {
      const key = callbackFn(item, index++)
      if (!Object.prototype.hasOwnProperty.call(result, key)) result[key] = []
      result[key].push(item)
    }
    return result
  }
}

if (typeof Map.groupBy !== 'function') {
  Map.groupBy = function groupBy(items, callbackFn) {
    const result = new Map()
    let index = 0
    for (const item of items) {
      const key = callbackFn(item, index++)
      let group = result.get(key)
      if (!group) {
        group = []
        result.set(key, group)
      }
      group.push(item)
    }
    return result
  }
}

const defineNonEnumerable = (target, name, fn) => {
  if (target && typeof target[name] !== 'function') {
    Object.defineProperty(target, name, {
      value: fn,
      writable: true,
      configurable: true
    })
  }
}

defineNonEnumerable(Array.prototype, 'at', function at(index) {
  const len = this.length >>> 0
  let k = Math.trunc(Number(index)) || 0
  if (k < 0) k += len
  if (k < 0 || k >= len) return undefined
  return this[k]
})

defineNonEnumerable(String.prototype, 'at', function at(index) {
  const str = String(this)
  const len = str.length
  let k = Math.trunc(Number(index)) || 0
  if (k < 0) k += len
  if (k < 0 || k >= len) return undefined
  return str.charAt(k)
})

defineNonEnumerable(Array.prototype, 'findLast', function findLast(predicate, thisArg) {
  for (let i = this.length - 1; i >= 0; i--) {
    const value = this[i]
    if (predicate.call(thisArg, value, i, this)) return value
  }
  return undefined
})

defineNonEnumerable(Array.prototype, 'findLastIndex', function findLastIndex(predicate, thisArg) {
  for (let i = this.length - 1; i >= 0; i--) {
    if (predicate.call(thisArg, this[i], i, this)) return i
  }
  return -1
})

defineNonEnumerable(Array.prototype, 'toReversed', function toReversed() {
  return Array.from(this).reverse()
})

defineNonEnumerable(Array.prototype, 'toSorted', function toSorted(compareFn) {
  if (compareFn !== undefined && typeof compareFn !== 'function') {
    throw new TypeError('The comparison function must be either a function or undefined')
  }
  return Array.from(this).sort(compareFn)
})

defineNonEnumerable(Array.prototype, 'toSpliced', function toSpliced(start, deleteCount, ...items) {
  const copy = Array.from(this)
  if (arguments.length === 0) return copy
  if (arguments.length === 1) copy.splice(start)
  else copy.splice(start, deleteCount, ...items)
  return copy
})

defineNonEnumerable(Array.prototype, 'with', function withIndex(index, value) {
  const copy = Array.from(this)
  const len = copy.length
  let actualIndex = Math.trunc(Number(index)) || 0
  if (actualIndex < 0) actualIndex += len
  if (actualIndex < 0 || actualIndex >= len) throw new RangeError('Invalid index')
  copy[actualIndex] = value
  return copy
})

const TypedArrayPrototype = Object.getPrototypeOf(Int8Array.prototype)
defineNonEnumerable(TypedArrayPrototype, 'at', Array.prototype.at)
defineNonEnumerable(TypedArrayPrototype, 'findLast', Array.prototype.findLast)
defineNonEnumerable(TypedArrayPrototype, 'findLastIndex', Array.prototype.findLastIndex)
defineNonEnumerable(TypedArrayPrototype, 'toReversed', function toReversed() {
  return new this.constructor(this).reverse()
})
defineNonEnumerable(TypedArrayPrototype, 'toSorted', function toSorted(compareFn) {
  return new this.constructor(this).sort(compareFn)
})
defineNonEnumerable(TypedArrayPrototype, 'with', function withIndex(index, value) {
  const copy = new this.constructor(this)
  const len = copy.length
  let actualIndex = Math.trunc(Number(index)) || 0
  if (actualIndex < 0) actualIndex += len
  if (actualIndex < 0 || actualIndex >= len) throw new RangeError('Invalid index')
  copy[actualIndex] = value
  return copy
})

defineNonEnumerable(String.prototype, 'isWellFormed', function isWellFormed() {
  const str = String(this)
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i)
    if (code >= 0xD800 && code <= 0xDBFF) {
      const next = str.charCodeAt(i + 1)
      if (!(next >= 0xDC00 && next <= 0xDFFF)) return false
      i++
    } else if (code >= 0xDC00 && code <= 0xDFFF) {
      return false
    }
  }
  return true
})

defineNonEnumerable(String.prototype, 'toWellFormed', function toWellFormed() {
  const str = String(this)
  let out = ''
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i)
    if (code >= 0xD800 && code <= 0xDBFF) {
      const next = str.charCodeAt(i + 1)
      if (next >= 0xDC00 && next <= 0xDFFF) {
        out += str[i] + str[i + 1]
        i++
      } else {
        out += '\uFFFD'
      }
    } else if (code >= 0xDC00 && code <= 0xDFFF) {
      out += '\uFFFD'
    } else {
      out += str[i]
    }
  }
  return out
})

defineNonEnumerable(Set.prototype, 'union', function union(other) {
  const result = new Set(this)
  for (const item of other) result.add(item)
  return result
})
defineNonEnumerable(Set.prototype, 'intersection', function intersection(other) {
  const result = new Set()
  const otherSet = other instanceof Set ? other : new Set(other)
  for (const item of this) if (otherSet.has(item)) result.add(item)
  return result
})
defineNonEnumerable(Set.prototype, 'difference', function difference(other) {
  const result = new Set(this)
  for (const item of other) result.delete(item)
  return result
})
defineNonEnumerable(Set.prototype, 'symmetricDifference', function symmetricDifference(other) {
  const result = new Set(this)
  for (const item of other) {
    if (result.has(item)) result.delete(item)
    else result.add(item)
  }
  return result
})
defineNonEnumerable(Set.prototype, 'isSubsetOf', function isSubsetOf(other) {
  const otherSet = other instanceof Set ? other : new Set(other)
  for (const item of this) if (!otherSet.has(item)) return false
  return true
})
defineNonEnumerable(Set.prototype, 'isSupersetOf', function isSupersetOf(other) {
  for (const item of other) if (!this.has(item)) return false
  return true
})
defineNonEnumerable(Set.prototype, 'isDisjointFrom', function isDisjointFrom(other) {
  const otherSet = other instanceof Set ? other : new Set(other)
  for (const item of this) if (otherSet.has(item)) return false
  return true
})

if (typeof ReadableStream !== 'undefined' && typeof ReadableStream.prototype[Symbol.asyncIterator] !== 'function') {
  Object.defineProperty(ReadableStream.prototype, Symbol.asyncIterator, {
    value: async function * asyncIterator() {
      const reader = this.getReader()
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) return
          yield value
        }
      } finally {
        reader.releaseLock()
      }
    },
    writable: true,
    configurable: true
  })
}

if (typeof Element !== 'undefined' && typeof Element.prototype.checkVisibility !== 'function') {
  Element.prototype.checkVisibility = function checkVisibility(options = {}) {
    if (!this.isConnected) return false
    const checkOpacity = Boolean(options?.opacityProperty || options?.checkOpacity)
    const checkVisibilityCss = Boolean(options?.visibilityProperty || options?.checkVisibilityCSS)
    let current = this
    while (current && current.nodeType === 1) {
      const style = window.getComputedStyle(current)
      if (!style || style.display === 'none' || style.contentVisibility === 'hidden') return false
      if (checkOpacity && parseFloat(style.opacity) === 0) return false
      if (current === this && checkVisibilityCss && (style.visibility === 'hidden' || style.visibility === 'collapse')) return false
      current = current.parentElement
    }
    return true
  }
}

if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID !== 'function' && typeof globalThis.crypto.getRandomValues === 'function') {
  globalThis.crypto.randomUUID = function randomUUID() {
    const bytes = new Uint8Array(16)
    globalThis.crypto.getRandomValues(bytes)
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }
}

if (typeof globalThis.structuredClone !== 'function') {
  globalThis.structuredClone = function structuredClone(value, seen = new WeakMap()) {
    if (value === null || typeof value !== 'object') return value
    if (seen.has(value)) return seen.get(value)
    if (value instanceof Date) return new Date(value.getTime())
    if (value instanceof RegExp) return new RegExp(value.source, value.flags)
    if (value instanceof ArrayBuffer) return value.slice(0)
    if (ArrayBuffer.isView(value)) return new value.constructor(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength))
    if (value instanceof Map) {
      const clone = new Map()
      seen.set(value, clone)
      value.forEach((v, k) => clone.set(globalThis.structuredClone(k, seen), globalThis.structuredClone(v, seen)))
      return clone
    }
    if (value instanceof Set) {
      const clone = new Set()
      seen.set(value, clone)
      value.forEach(v => clone.add(globalThis.structuredClone(v, seen)))
      return clone
    }
    if (Array.isArray(value)) {
      const clone = []
      seen.set(value, clone)
      for (let i = 0; i < value.length; i++) clone[i] = globalThis.structuredClone(value[i], seen)
      return clone
    }
    const clone = {}
    seen.set(value, clone)
    for (const key of Object.keys(value)) clone[key] = globalThis.structuredClone(value[key], seen)
    return clone
  }
}
