const frameAssets = import.meta.glob<string>('/optimized-optimized-video-frames/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})

const numberedFrames = Object.entries(frameAssets)
  .map(([path, url]) => {
    const match = path.match(/_(\d+)\./)
    if (!match) {
      throw new Error(`Frame filename does not contain a sequence number: ${path}`)
    }

    return { number: Number(match[1]), url }
  })
  .sort((a, b) => a.number - b.number)

if (numberedFrames.length === 0) {
  throw new Error('No video frames were found in optimized-optimized-video-frames.')
}

for (let index = 0; index < numberedFrames.length; index += 1) {
  if (numberedFrames[index].number !== index + 1) {
    throw new Error(`Frame sequence is missing frame ${index + 1}.`)
  }
}

export const frameUrls = numberedFrames.map(({ url }) => url)
