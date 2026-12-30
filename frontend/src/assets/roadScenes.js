import agraDay from './01-agra-yamuna-light.webp'
import agraNight from './01-agra-yamuna-dark.webp'
import jaipurDay from './02-jaipur-pink-city-light.webp'
import jaipurNight from './02-jaipur-pink-city-dark.webp'
import mumbaiDay from './03-mumbai-sea-link-light.webp'
import mumbaiNight from './03-mumbai-sea-link-dark.webp'
import keralaDay from './04-kerala-backwaters-light.webp'
import keralaNight from './04-kerala-backwaters-dark.webp'
import ladakhDay from './05-ladakh-highway-light.webp'
import ladakhNight from './05-ladakh-highway-dark.webp'

export const ladakh = { light: ladakhDay, dark: ladakhNight, focus: '24%' }

// Keep a landmark or vehicle in view when the wide artwork is cropped on phones.
export const roadScenes = [
  { light: agraDay, dark: agraNight, focus: '82%' },
  { light: jaipurDay, dark: jaipurNight, focus: '76%' },
  { light: mumbaiDay, dark: mumbaiNight, focus: '24%' },
  { light: keralaDay, dark: keralaNight, focus: '22%' },
  ladakh,
]
