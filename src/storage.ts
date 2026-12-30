import { seed, type Data, type Evidence } from './model'

const key = 'convive.demo.v1'
export function loadData(): Data {
  const json = localStorage.getItem(key)
  if (json) return JSON.parse(json)
  const data = seed()
  saveData(data)
  return data
}
export const saveData = (data: Data) => localStorage.setItem(key, JSON.stringify(data))

function access<T>(mode: IDBTransactionMode, op: (table: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('convive.demo.files', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('files')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('files', mode)
      const result = op(tx.objectStore('files'))
      tx.oncomplete = () => resolve(result.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}
export async function attach(file: File | Evidence): Promise<Evidence> {
  if (!(file instanceof File)) return file
  const id = crypto.randomUUID()
  await access('readwrite', (store) => store.put(file, id))
  return { id, mime: file.type, name: file.name }
}
export const clearFiles = () => access('readwrite', (table) => table.clear())
export const readFile = (id: string): Promise<Blob> => access('readonly', (table) => table.get(id))
