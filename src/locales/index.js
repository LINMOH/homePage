import { ref, computed } from 'vue'
import zhCN from './zh-CN'
import enUS from './en-US'

export const languages = [
  { code: 'zh', name: '简体中文', flag: '/flags/china.png', shortCode: 'ZH' },
  { code: 'en', name: 'English', flag: '/flags/usa.png', shortCode: 'EN' }
]

const messages = {
  'zh': zhCN,
  'en': enUS
}

const currentLanguage = ref(localStorage.getItem('language') || 'en')

export { currentLanguage }

export const setLanguage = (lang) => {
  if (messages[lang]) {
    currentLanguage.value = lang
    localStorage.setItem('language', lang)
  }
}

export const getCurrentLanguage = () => currentLanguage.value

export const t = (path) => {
  const keys = path.split('.')
  let result = messages[currentLanguage.value]

  for (const key of keys) {
    if (result && typeof result === 'object') {
      result = result[key]
    } else {
      return path
    }
  }

  return result || path
}

export const currentLanguageInfo = computed(() => {
  return languages.find(lang => lang.code === currentLanguage.value) || languages[0]
})

export const getPublicPath = (path) => {
  return path
}

export function useLocaleContent() {
  const content = computed(() => {
    const lang = currentLanguage.value
    if (lang === 'zh') return zhCN
    return enUS
  })

  return { content, currentLanguage }
}