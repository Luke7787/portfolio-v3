const desktopAssets = import.meta.glob<string>('/optimized-video-frames/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})

const mobileAssets = import.meta.glob<string>('/optimized-video-frames-mobile/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})

function readFrames(assets: Record<string, string>, folder: string) {
  const numberedFrames = Object.entries(assets)
    .map(([path, url]) => {
      const match = path.match(/_(\d+)\./)
      if (!match) {
        throw new Error(`Frame filename does not contain a sequence number: ${path}`)
      }

      return { number: Number(match[1]), url }
    })
    .sort((a, b) => a.number - b.number)

  if (numberedFrames.length === 0) {
    throw new Error(`No video frames were found in ${folder}.`)
  }

  for (let index = 0; index < numberedFrames.length; index += 1) {
    if (numberedFrames[index].number !== index + 1) {
      throw new Error(`${folder} is missing frame ${index + 1}.`)
    }
  }

  return numberedFrames.map(({ url }) => url)
}

const desktopFrameUrls = readFrames(desktopAssets, 'optimized-video-frames')
const mobileFrameUrls = readFrames(mobileAssets, 'optimized-video-frames-mobile')

export const compactSequence = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches

export const frameSource = compactSequence
  ? { width: 1600, height: 900, maxPixelRatio: 2 }
  : { width: 1920, height: 1080, maxPixelRatio: 1.5 }

export const frameUrls = compactSequence ? mobileFrameUrls : desktopFrameUrls
