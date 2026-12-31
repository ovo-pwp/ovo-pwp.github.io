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
menu.onclick = () => toggleNav(!nav.classList.contains('open'))
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleNav(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleNav(false)
    menu.focus()
  }
})

const grid = one('.grid')
const projects = Array.from(grid.querySelectorAll('.project'))
const filters = Array.from(document.querySelectorAll('[data-filter]'))
function filter(button) {
  const type = button.dataset.filter
  filters.forEach(el => el.setAttribute('aria-pressed', String(el === button)))
  let total = 0
  for (const project of projects) {
    project.hidden = type !== 'all' && project.dataset.type !== type
    if (!project.hidden) total++
  }
  grid.className = 'grid ' + (total === 1 ? 'show-one' : total === 2 ? 'show-two' : total === 3 ? 'show-three' : 'show-all')
  one('#count').textContent = String(total).padStart(2, '0')
  one('#result').textContent = button.textContent + '，共 ' + total + ' 个项目'
}
filters.forEach(btn => { btn.onclick = () => filter(btn) })
filter(filters[0])
one('.filters').hidden = false

const dialog = one('#detail')
const content = one('#detail-content')
const projectHash = slug => '#project-' + slug
function showProject() {
  const project = projects.find(card => projectHash(card.dataset.slug) === location.hash)
  if (!project) {
    if (dialog.open) dialog.close()
    return
  }
  if (project.hidden) filter(filters[0])
  content.replaceChildren(project.querySelector('template').content.cloneNode(true))
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function closeProject() {
  if (history.state?.portfolioDetail) {
    history.back()
  } else {
    dialog.close()
    history.replaceState(null, '', '#projects')
    one('#projects').scrollIntoView()
  }
}
if (typeof dialog.showModal === 'function') {
  projects.forEach(project => {
    const button = project.querySelector('.more')
    button.hidden = false
    button.onclick = () => {
      history.pushState({ portfolioDetail:true }, '', projectHash(project.dataset.slug))
      showProject()
    }
  })
  one('.dismiss').onclick = closeProject
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeProject() })
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect()
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) closeProject()
  })
  window.addEventListener('hashchange', showProject)
  window.addEventListener('popstate', showProject)
  showProject()
}
