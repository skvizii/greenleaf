import {createHash} from 'node:crypto'
import {createReadStream, createWriteStream, existsSync} from 'node:fs'
import {readFile, readdir, rename, rm} from 'node:fs/promises'
import {pipeline} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const manifest = JSON.parse(await readFile('media.json', 'utf8'))
const url = 'https://greenleaf-obs.ru/wp-content/uploads/2026/08/ПРЕЗЕНТАЦИЯ-КОМПАНИИ-АЙФОН-ДЛЯ-ТИЛЬДА.mp4'
async function* verify(stream, [size, digest], name) {
  const hash = createHash('sha256')
  let bytes = 0
  for await (const chunk of stream) {
    bytes += chunk.length
    if (bytes > size) throw Error('Превышен размер файла ' + name)
    hash.update(chunk)
    yield chunk
  }
  if (bytes !== size || hash.digest('hex') !== digest) throw Error('Не совпал файл ' + name)
}
const video = 'media/p5.mp4'
if (!existsSync(video)) {
  const tmp = video + '.' + process.pid + '.part'
  try {
    const response = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(900000)})
    if (response.status !== 200) throw Error('Статус загрузки презентации ' + response.status)
    await pipeline(verify(response.body, manifest['p5.mp4'], video), createWriteStream(tmp, {flags:'wx'}))
    await rename(tmp, video)
  } finally {
    await rm(tmp, {force:true})
  }
}
if ((await readdir('media')).length !== Object.keys(manifest).length) throw Error('Проверьте состав папки media')
for (const [file, spec] of Object.entries(manifest)) {
  if (!/^[\w.-]+\.(?:png|jpg|svg|mp4|webm|pdf)$/.test(file)) throw Error('Неожиданное имя ' + file)
  for await (const chunk of verify(createReadStream('media/'+file), spec, file)) {}
}
console.log('Проверено материалов', Object.keys(manifest).length)
