import { createServer } from 'vite'

// No POSIX env assignments, shell parsing or assumptions about the port.
const server = await createServer({
  mode: 'phone',
  server: { host: '0.0.0.0', https: {} },
})
try {
  if (!server.config.server.https)
    throw Error('HTTPS non disponibile / HTTPS unavailable')
  await server.listen()
  const urls = server.resolvedUrls?.network ?? []
  if (urls.some((url) => !url.startsWith('https://')))
    throw Error('HTTPS richiesto / HTTPS required')
  console.log(
    '\nTELEFONO / PHONE: stessa rete Wi-Fi privata / same private Wi-Fi',
  )
  console.log(
    'Usa HTTPS, non HTTP o localhost. / Use HTTPS, not HTTP or localhost.',
  )
  for (const url of urls) console.log('  TELEFONO / PHONE → ' + url)
  if (!urls.length)
    console.warn(
      'Nessun indirizzo LAN. Controlla il Wi-Fi. / No LAN address. Check Wi-Fi.',
    )
  console.log(
    'Certificato autofirmato: verifica che sia il tuo PC. / Self-signed: verify this is your PC.',
  )
  console.log('Ctrl+C: arresta / stop\n')
} catch (error) {
  await server.close()
  throw error
}
