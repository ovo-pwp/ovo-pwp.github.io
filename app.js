'use strict'
const one = selector => document.querySelector(selector)
const root = document.documentElement
const theme = one('.theme')
const media = matchMedia('(prefers-color-scheme: dark)')
function applyTheme(choice) {
  root.dataset.theme = choice
  const dark = choice === 'dark'
  theme.title = dark ? '切换浅色模式' : '切换深色模式'
  theme.setAttribute('aria-label', theme.title)
  one('meta[name="theme-color"]').content = dark ? '#142521' : '#faf9f3'
}
let preferred = root.dataset.theme
applyTheme(preferred || (media.matches ? 'dark' : 'light'))
theme.hidden = false
theme.addEventListener('click', () => {
  preferred = root.dataset.theme === 'dark' ? 'light' : 'dark'
  applyTheme(preferred)
  try { localStorage.setItem('ovo:theme', preferred) } catch { /* Device storage can be disabled */ }
})
media.addEventListener?.('change', e => {
  if (!preferred) applyTheme(e.matches ? 'dark' : 'light')
})

const menu = one('.mobile-menu')
const nav = one('#nav')
const toggleNav = open => {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? '关闭导航' : '展开导航')
  nav.classList.toggle('open', open)
}
menu.hidden = false
root.classList.add('js')
menu.onclick = () => {
  const open = !nav.classList.contains('open')
  toggleNav(open)
  if (open) nav.querySelector('a').focus({ preventScroll:true })
}
document.addEventListener('focusin', e => {
  if (nav.classList.contains('open') && !nav.contains(e.target) && !menu.contains(e.target)) toggleNav(false)
})
document.addEventListener('click', e => {
  if (nav.classList.contains('open') && !menu.contains(e.target)) toggleNav(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleNav(false)
    menu.focus()
  }
})
matchMedia('(max-width:740px)').addEventListener?.('change', () => toggleNav(false))

const grid = one('.grid')
const projects = Array.from(grid.querySelectorAll('.project'))
const localDemos = grid.querySelectorAll('a[href^="demos/"]')
const filters = Array.from(document.querySelectorAll('[data-filter]'))
let activeFilter
function filter(button) {
  if (activeFilter === button) return
  activeFilter = button
  const type = button.dataset.filter
  filters.forEach(el => el.setAttribute('aria-pressed', String(el === button)))
  let total = 0
  for (const project of projects) {
    project.hidden = type !== 'all' && project.dataset.type !== type
    if (!project.hidden) total++
  }
  // Carry only the matching category into local demos.
  for (const link of localDemos) {
    link.search = type === 'app' ? '?tag=app' : ''
  }
  grid.className = 'grid ' + (total === 1 ? 'show-one' : total === 2 ? 'show-two' : total === 3 ? 'show-three' : 'show-all')
  one('#count').textContent = String(total).padStart(2, '0')
  one('#result').textContent = button.textContent + '，共 ' + total + ' 个项目'
}

const dialog = one('#detail')
const content = one('#detail-content')
const projectHash = slug => '#project-' + slug
const local = location.protocol === 'file:'
const pageTitle = document.title
let currentProject = null

function listURL(tag) {
  const url = new URL(location.href)
  // file: history entries can only change the fragment.
  if (!local) {
    if (tag === 'all') url.searchParams.delete('tag')
    else url.searchParams.set('tag', tag)
  }
  url.hash = local && tag !== 'all' ? '#projects-' + tag : '#projects'
  return url
}
function selectedTag() {
  if (local && location.hash.startsWith('#projects')) return location.hash.slice('#projects-'.length) || 'all'
  return (local && history.state?.tag) || new URLSearchParams(location.search).get('tag') || 'all'
}
function updateView() {
  const project = projects.find(card => projectHash(card.dataset.slug) === location.hash)
  const tag = selectedTag()
  const choice = filters.find(btn => btn.dataset.filter === tag) || filters[0]
  // A direct link always wins over an unrelated category in a pasted URL.
  const target = project || projects.find(card => '#' + card.id === location.hash)
  filter(target && tag !== target.dataset.type ? filters[0] : choice)
  if (!project || !dialog.showModal) {
    if (dialog.open) dialog.close()
    currentProject = null
    document.title = pageTitle
    if (local && location.hash.startsWith('#projects-')) one('#projects').scrollIntoView()
    return
  }
  if (project === currentProject && dialog.open) return
  currentProject = project
  content.replaceChildren(project.querySelector('template').content.cloneNode(true))
  const demo = content.querySelector('a[href^="demos/"]')
  if (demo) demo.href = project.querySelector('.live').href
  one('.detail-bar .overline').textContent = content.querySelector('.overline').textContent
  content.querySelector('.overline').remove()
  setupShare(project, tag)
  document.title = one('#dialog-title').textContent + ' · 小白的作品集'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function setupShare(project, tag) {
  const links = content.querySelector('.modal-links')
  links.append(one('#share-controls').content.cloneNode(true))
  const share = links.querySelector('button')
  const input = links.querySelector('input')
  // Build a clean public URL even when testing locally or visiting a campaign link.
  const url = new URL(one('link[rel=canonical]').href)
  if (tag === project.dataset.type) url.searchParams.set('tag', tag)
  url.hash = projectHash(project.dataset.slug)
  input.value = url.href
  share.onclick = async () => {
    try {
      await navigator.clipboard.writeText(input.value)
      share.textContent = '链接已复制'
      input.hidden = true
    } catch {
      share.textContent = '请手动复制'
      input.hidden = false
      input.focus()
      input.select()
    }
  }
}
function closeProject() {
  if (history.state?.portfolioDetail) {
    history.back()
    return
  }
  const card = currentProject
  history.replaceState(null, '', listURL(activeFilter.dataset.filter))
  updateView()
  card.scrollIntoView({ block:'center', behavior:'instant' })
  card.querySelector('.more').focus({ preventScroll:true })
}

filters.forEach(btn => {
  btn.onclick = () => {
    history.replaceState(null, '', listURL(btn.dataset.filter))
    filter(btn)
  }
})
one('.filters').hidden = false
if (typeof dialog.showModal === 'function') {
  projects.forEach(project => {
    const button = project.querySelector('.more')
    button.hidden = false
    button.onclick = () => {
      const tag = activeFilter.dataset.filter
      history.pushState({ portfolioDetail:true, tag }, '', projectHash(project.dataset.slug))
      updateView()
    }
  })
  one('.dismiss').onclick = closeProject
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeProject() })
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect()
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) closeProject()
  })
}
window.addEventListener('hashchange', updateView)
window.addEventListener('popstate', updateView)
updateView()
