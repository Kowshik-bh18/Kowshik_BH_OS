import './style.css'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { mountEngineeringLab } from './engineeringLab'

type Profile = {
  name: string
  headline: string
  introduction: string
  location: string
  email: string
  linkedin_url: string
  github_url: string
  leetcode_url: string
}

type Project = {
  id: number
  name: string
  description: string
  repository_url: string
  live_url: string
  technologies: string[]
  topics?: string[]
  readme?: string
  slug?: string
  category: string
  featured: boolean
  stars: number
}

type Experience = {
  company: string
  role: string
  start_date: string
  end_date: string
  summary: string
  location: string
}

type Skill = {
  name: string
  category: string
  level: number
}

type Certification = {
  id?: number
  name: string
  issuer: string
  credential_url: string
  badge_image_url: string
  focus_areas: string
}

type ChatResponse = {
  session_key?: string
  persona?: string
  intent?: string
  answer?: string
  ai_status?: 'model' | 'local' | 'fallback'
  projects?: Project[]
  detail?: string
}

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'
const fallbackCertifications: Certification[] = [
  {
    name: 'Certified Kubernetes Administrator (CKA)',
    issuer: 'The Linux Foundation',
    credential_url: 'https://www.credly.com/badges/65c4b6c7-1c1c-4474-b0f3-d1ba40b30856/public_url',
    badge_image_url: 'https://images.credly.com/images/8b8ed108-e77d-4396-ac59-2504583b9d54/linkedin_thumb_cka_from_cncfsite__281_29.png',
    focus_areas: 'Cluster administration, installation, networking, security, maintenance, and troubleshooting',
  },
  {
    name: 'Certified Kubernetes Application Developer (CKAD)',
    issuer: 'The Linux Foundation',
    credential_url: 'https://www.credly.com/badges/921d3e02-f29f-4dc3-9db0-41f5fc60b71f',
    badge_image_url: 'https://images.credly.com/images/cc8adc83-1dc6-4d57-8e20-22171247e052/linkedin_thumb_blob',
    focus_areas: 'Application resources, observability, networking, and persistent state',
  },
]
const fallbackProjects: Project[] = [
  { id: 1, name: 'AIML Roadmap Generator', description: 'An intelligent personalized roadmap generator using RAG, vector search, Django and LLM integrations.', repository_url: 'https://github.com/Kowshik-bh18/AIML_Based_Roadmap_Generator_for_Skill_Development', live_url: '', technologies: ['Django', 'RAG', 'LLM'], category: 'AI / Agent', featured: true, stars: 0 },
  { id: 2, name: 'Kubeagent', description: 'A Kubernetes-focused agent and deployment project written in Go.', repository_url: 'https://github.com/Kowshik-bh18/kubeagent', live_url: '', technologies: ['Go', 'Kubernetes'], category: 'Cloud Native', featured: true, stars: 0 },
  { id: 3, name: 'Dormitory Management System', description: 'A full-stack hostel management platform with room allocation, visitor tracking, chat support, RBAC, and optimized database workflows.', repository_url: '', live_url: '', technologies: ['Django', 'SQLite', 'JavaScript'], category: 'Full-Stack', featured: true, stars: 0 },
]

const state = {
  profile: {
    name: 'Kowshik B H',
    headline: 'Software Engineer  /  Cloud & DevOps  /  AI Agent Engineering',
    introduction: 'Computer Science graduate focused on building scalable and reliable software systems, with experience in agentic AI, RAG applications, backend engineering, and cloud automation.',
    location: 'Bengaluru, India',
    email: 'kowshikbh18@gmail.com',
    linkedin_url: 'https://www.linkedin.com/in/kowshikbh',
    github_url: 'https://github.com/Kowshik-bh18',
    leetcode_url: 'https://leetcode.com/u/kbh_6281',
  } as Profile,
  projects: fallbackProjects,
  experience: [
    { company: 'Guidewire Software', role: 'Automation Engineer Intern', start_date: 'Jun 2026', end_date: 'Present', location: 'Bengaluru, India', summary: 'Python and Bash automation for AWS and Kubernetes workflows, agentic AI solutions, CI/CD support, JFrog and SonarQube.' },
    { company: 'Edufu Technologies (CampusPe)', role: 'Generative AI Intern', start_date: 'Feb 2026', end_date: 'May 2026', location: 'Bengaluru, India', summary: 'LLM and RAG systems, backend REST APIs for AI features, and prompt engineering.' },
  ] as Experience[],
  certifications: fallbackCertifications,
  skills: [
    { name: 'Python', category: 'Languages', level: 92 }, { name: 'Java', category: 'Languages', level: 82 },
    { name: 'JavaScript', category: 'Languages', level: 82 }, { name: 'Go', category: 'Languages', level: 76 },
    { name: 'Django', category: 'Backend', level: 90 }, { name: 'REST APIs', category: 'Backend', level: 88 },
    { name: 'PostgreSQL', category: 'Backend', level: 78 }, { name: 'AWS', category: 'Cloud & DevOps', level: 84 },
    { name: 'Kubernetes', category: 'Cloud & DevOps', level: 88 }, { name: 'Docker', category: 'Cloud & DevOps', level: 88 },
    { name: 'Terraform', category: 'Cloud & DevOps', level: 78 }, { name: 'GitHub Actions', category: 'Cloud & DevOps', level: 84 },
    { name: 'LangGraph', category: 'AI & Agents', level: 82 }, { name: 'RAG', category: 'AI & Agents', level: 88 },
    { name: 'Amazon Bedrock', category: 'AI & Agents', level: 82 },
  ] as Skill[],
  messages: [] as { role: 'visitor' | 'assistant'; content: string }[],
  sessionKey: (() => {
    try {
      const existing = sessionStorage.getItem('kbh-ai-session')
      if (existing) return existing
      const key = crypto.randomUUID()
      sessionStorage.setItem('kbh-ai-session', key)
      return key
    } catch {
      return crypto.randomUUID()
    }
  })(),
  orbState: 'idle',
  projectQuery: '',
  projectCategory: 'All',
  showAllProjects: false,
}

let cleanupHeroScene: (() => void) | null = null
let updateHeroMood: (status: string) => void = () => undefined
let cleanupPortraitTilt: (() => void) | null = null

async function fetchJson(path: string) {
  const response = await fetch(`${API}${path}`)
  if (!response.ok) throw new Error(`API ${response.status}`)
  return response.json()
}

async function loadData() {
  const paths = ['/profile/', '/projects/', '/experience/', '/skills/']
  const results = await Promise.allSettled(paths.map(fetchJson))
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.warn(`Portfolio data request failed: ${paths[index]}`, result.reason)
    }
  })
  const profileData = results[0].status === 'fulfilled' ? results[0].value : null
  const projects = results[1].status === 'fulfilled' ? results[1].value : null
  const experience = results[2].status === 'fulfilled' ? results[2].value : null
  const skills = results[3].status === 'fulfilled' ? results[3].value : null
  if (profileData?.profile) state.profile = profileData.profile
  if (profileData?.certifications?.length) state.certifications = profileData.certifications
  if (projects?.length) state.projects = projects
  if (experience?.experience?.length) state.experience = experience.experience
  if (skills?.length) state.skills = skills
  if (profileData?.profile || projects?.length || experience?.experience?.length || skills?.length) {
    render()
  }
}

function icon(name: string) {
  const icons: Record<string, string> = {
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.87c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.6 9.6 0 0 1 12 6.3c.85 0 1.71.11 2.51.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85V21c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24"><path d="M6.5 8.5V18M6.5 6v.01M10.5 18v-5.2c0-2.15 3-2.35 3 0V18M10.5 10.2V18M13.5 12.8c.6-1.5 4.5-2.2 4.5 1.1V18"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
  }
  return icons[name] || ''
}

function particleField() {
  return `<div class="particle-field" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
    `<i style="--i:${i};--x:${(i * 37) % 100};--y:${(i * 61) % 100};--d:${3 + (i % 7)}s"></i>`
  ).join('')}</div>`
}

function projectCard(project: Project, index: number) {
  const technologies = (project.technologies || []).slice(0, 4).map(item => `<span>${escapeHtml(item)}</span>`).join('')
  const repositoryUrl = safeUrl(project.repository_url)
  const liveUrl = safeUrl(project.live_url)
  const links = [
    repositoryUrl ? `<a href="${repositoryUrl}" target="_blank" rel="noreferrer">View source ${icon('arrow')}</a>` : '',
    liveUrl ? `<a href="${liveUrl}" target="_blank" rel="noreferrer">Live demo ${icon('arrow')}</a>` : '',
  ].join('')
  return `<article class="project-card" style="--delay:${index * 80}ms">
    <div class="project-art project-art--${projectVisual(project)}" aria-hidden="true">
      <span class="scene-tag">${escapeHtml((project.technologies || [project.category || 'BUILD'])[0])}</span>
      <b class="scene-index">${String(index + 1).padStart(2, '0')}</b>
      <div class="project-scene-object"><i></i><i></i><i></i><i></i><b></b></div>
    </div>
    <div class="project-top"><span>${String(index + 1).padStart(2, '0')}</span><span class="project-category">${escapeHtml(projectCategory(project))}</span></div>
    <h3>${escapeHtml(project.name)}</h3>
    <p>${escapeHtml(projectDescription(project))}</p>
    <div class="tech">${technologies}</div>
    <div class="project-links">${links}</div>
  </article>`
}

function projectVisual(project: Project) {
  const text = `${project.name} ${project.description} ${project.category} ${(project.technologies || []).join(' ')}`.toLowerCase()
  if (/(kubernetes|kube|docker|terraform|aws|devops|cluster)/.test(text)) return 'cloud'
  if (/(\bai\b|aiml|machine learning|llm|rag|agent|langchain|langgraph|roadmap)/.test(text)) return 'ai'
  if (/(analytics|data|tracking|finance|metric|monitor)/.test(text)) return 'data'
  if (/(commerce|dormitory|management|django|react|javascript|web|dashboard)/.test(text)) return 'product'
  return 'code'
}

function safeUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? escapeHtml(url.toString()) : ''
  } catch {
    return ''
  }
}

function certificationCard(certification: Certification, acronym: 'CKA' | 'CKAD', index = 0) {
  const credentialUrl = safeUrl(certification.credential_url)
  const badgeUrl = safeUrl(certification.badge_image_url)
  return `<article class="credential-card reveal credential-card--${acronym.toLowerCase()}" style="--delay:${index * 140}ms" data-credential="${acronym}">
    <div class="credential-badge">
      ${badgeUrl ? `<img src="${badgeUrl}" alt="${acronym} digital badge" loading="lazy" decoding="async">` : `<span>${acronym}</span>`}
      <span class="credential-check">✓ VERIFIED</span>
    </div>
    <div class="credential-copy">
      <div class="credential-kicker"><span>${acronym}</span><span>THE LINUX FOUNDATION</span></div>
      <h3>${escapeHtml(certification.name.replace(` (${acronym})`, ''))}</h3>
      <p class="credential-issuer">${escapeHtml(certification.issuer)}</p>
      <p class="credential-focus">${escapeHtml(certification.focus_areas)}</p>
      ${credentialUrl ? `<a class="credential-link" href="${credentialUrl}" target="_blank" rel="noreferrer">Open verified Credly badge ${icon('arrow')}</a>` : ''}
    </div>
  </article>`
}

function projectCategory(project: Project) {
  if (project.category && project.category !== 'Project') return project.category
  const details = `${project.name} ${project.description} ${(project.technologies || []).join(' ')}`.toLowerCase()
  if (/(kubernetes|cloud|terraform|docker|devops|aws|kube)/.test(details)) return 'Cloud & DevOps'
  if (/(ai|llm|rag|agent|langchain|langgraph)/.test(details)) return 'AI & Agents'
  const readme = (project.readme || '').toLowerCase()
  if (/(kubernetes|cloud|terraform|docker|devops|aws|kube)/.test(readme)) return 'Cloud & DevOps'
  if (/(ai|llm|rag|agent|langchain|langgraph)/.test(readme)) return 'AI & Agents'
  const text = `${details} ${readme}`
  if (/(django|react|javascript|api|web)/.test(text)) return 'Software'
  return 'Other'
}

function projectDescription(project: Project) {
  if (project.description && !/no public description/i.test(project.description)) {
    return project.description
  }
  return project.readme
    ? 'No short GitHub summary yet. Open the repository README for verified details.'
    : 'No public summary yet. Open the repository to explore its source.'
}

function uniqueProjects() {
  const projects = new Map<string, Project>()
  for (const project of state.projects.filter(item => item.name.toLowerCase().replace(/[^a-z0-9]/g, '') !== 'kowshikbh18')) {
    const key = project.name.toLowerCase().replace(/[^a-z0-9]/g, '')
    const existing = projects.get(key)
    if (!existing) {
      projects.set(key, { ...project })
      continue
    }

    const hasDescription = (value: string) => Boolean(value && !/no public description/i.test(value))
    const quality = (item: Project) =>
      (item.featured ? 1000 : 0) +
      (hasDescription(item.description) ? 100 : 0) +
      (item.repository_url ? 2 : 0) +
      (item.live_url ? 1 : 0)
    const preferred = quality(project) > quality(existing) ? project : existing
    const secondary = preferred === project ? existing : project
    projects.set(key, {
      ...preferred,
      description: hasDescription(preferred.description) ? preferred.description : secondary.description,
      repository_url: preferred.repository_url || secondary.repository_url,
      live_url: preferred.live_url || secondary.live_url,
      technologies: [...new Set([...(preferred.technologies || []), ...(secondary.technologies || [])])],
      topics: [...new Set([...(preferred.topics || []), ...(secondary.topics || [])])],
      readme: preferred.readme || secondary.readme,
      featured: preferred.featured || secondary.featured,
      stars: Math.max(preferred.stars, secondary.stars),
    })
  }
  return [...projects.values()]
}

function renderProjectResults() {
  const grid = document.querySelector<HTMLDivElement>('#project-grid')
  if (!grid) return

  const curated = ['dormitory management system', 'smart city management system', 'aiml based roadmap generator', 'kubeagent']
  const query = state.projectQuery.trim().toLowerCase()
  const projects = uniqueProjects()
  const filtered = projects
    .filter(project => state.projectCategory === 'All' || projectCategory(project) === state.projectCategory)
    .filter(project => !query || [
      project.name, project.description, project.readme || '', project.category,
      ...(project.technologies || []), ...(project.topics || []),
    ].join(' ').toLowerCase().includes(query))
    .sort((a, b) => {
      const aPriority = a.featured || curated.some(name => a.name.toLowerCase().includes(name)) ? 1 : 0
      const bPriority = b.featured || curated.some(name => b.name.toLowerCase().includes(name)) ? 1 : 0
      const hasVerifiedDescription = (project: Project) =>
        Boolean(project.description && !/no public description/i.test(project.description))
      const descriptionScore = Number(hasVerifiedDescription(b)) - Number(hasVerifiedDescription(a))
      return bPriority - aPriority || descriptionScore || b.stars - a.stars || a.name.localeCompare(b.name)
    })
  const shown = state.showAllProjects || query || state.projectCategory !== 'All'
    ? filtered
    : filtered.slice(0, 6)
  grid.innerHTML = shown.length
    ? shown.map(projectCard).join('')
    : '<p class="projects-empty">No projects match that search. Try another technology or category.</p>'

  const count = document.querySelector('#project-count')
  if (count) count.textContent = `${filtered.length} ${filtered.length === 1 ? 'project' : 'projects'}`
  const toggle = document.querySelector<HTMLButtonElement>('#project-toggle')
  if (toggle) {
    toggle.hidden = filtered.length <= 6 || Boolean(query) || state.projectCategory !== 'All'
    toggle.textContent = state.showAllProjects ? 'Show featured projects' : `Browse all ${filtered.length} projects`
    toggle.setAttribute('aria-expanded', String(state.showAllProjects))
  }
}

async function initializeHeroScene() {
  const canvas = document.querySelector<HTMLCanvasElement>('#hero-canvas')
  const host = canvas?.parentElement
  if (!canvas || !host) return

  try {
    const { mountHeroScene } = await import('./heroScene')
    if (!canvas.isConnected) return
    const heroScene = mountHeroScene(canvas, host)
    cleanupHeroScene = heroScene.cleanup
    updateHeroMood = heroScene.setMood
    updateHeroMood(state.orbState)
    host.classList.add('webgl-ready')
  } catch (error) {
    canvas.hidden = true
    console.warn('3D hero unavailable; using the CSS orb fallback.', error)
  }
}


function render() {
  cleanupHeroScene?.()
  cleanupHeroScene = null
  cleanupPortraitTilt?.()
  cleanupPortraitTilt = null
  const p = state.profile
  const experience = state.experience.map((item, index) => `<article class="timeline-item">
    <div class="timeline-marker">${String(index + 1).padStart(2, '0')}</div>
    <div><span class="timeline-period">${item.start_date} — ${item.end_date}</span><h3>${item.role}</h3><h4>${item.company}</h4><p>${item.summary}</p></div>
  </article>`).join('')
  const categories = [...new Set(state.skills.map(skill => skill.category))]
  const certifications = [...state.certifications]
    .sort((left, right) => Number(/\bCKAD\b/i.test(left.name)) - Number(/\bCKAD\b/i.test(right.name)))
    .map((certification, index) =>
      certificationCard(certification, /\bCKAD\b/i.test(certification.name) ? 'CKAD' : 'CKA', index)
    ).join('')
  const skillGroups = categories.map(category => {
    const skills = state.skills.filter(skill => skill.category === category)
    return `<div class="skill-group"><h3>${category}</h3>${skills.map(skill => `<div class="skill-row"><span>${skill.name}</span><div class="skill-track"><i style="width:${skill.level}%"></i></div></div>`).join('')}</div>`
  }).join('')

  document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
    ${particleField()}
    <header class="nav-wrap">
      <nav>
        <a class="brand" href="#top" aria-label="Home"><span>KB</span><b>H</b></a>
        <button class="menu-toggle" aria-label="Toggle menu">Menu</button>
        <div class="nav-links">
          <a href="#chat">AI guide</a><a href="#work">Projects</a><a href="#engineering-lab">Lab</a><a href="#about">About</a><a href="#experience">Experience</a><a href="#certifications">Certifications</a><a href="#connect">Contact</a>
          <a class="nav-cta" href="#opportunity">Start a conversation ${icon('arrow')}</a>
        </div>
      </nav>
    </header>

    <main id="top">
      <section class="hero-section">
        <div class="hero-grid">
          <div class="hero-copy reveal">
            <div class="status-pill"><i></i> Available for software, cloud & AI opportunities</div>
            <p class="eyebrow">Hello, I'm</p>
            <h1>${escapeHtml(p.name)}</h1>
            <h2>${escapeHtml(p.headline)}</h2>
            <p class="hero-description">${escapeHtml(p.introduction)}</p>
            <div class="hero-actions">
              <a class="primary-button" href="#work">Explore my work ${icon('arrow')}</a>
              <a class="text-button" href="#opportunity">Work with me <span>↗</span></a>
              <a class="text-button resume-download" href="/Kowshik_BH_Resume.pdf" download>Download resume <span>↓</span></a>
            </div>
          </div>

          <div class="representative reveal" id="representative">
            <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
            <div class="orb-shell">
              <div class="orb-fallback" aria-hidden="true"></div>
              <canvas id="hero-canvas" aria-hidden="true"></canvas>
            </div>
            <div class="portrait-float">
              <figure class="portrait-card" id="portrait-card">
                <img src="/kowshik-portrait.webp" alt="Kowshik B H in a cloud and DevOps workspace" fetchpriority="high" decoding="async">
                <span class="portrait-sheen" aria-hidden="true"></span>
                <figcaption>
                  <span>ENGINEERING / PROFILE 01</span>
                  <strong>Kowshik B H</strong>
                  <small>Cloud · Kubernetes · AI</small>
                </figcaption>
              </figure>
            </div>
            <div class="portrait-chip portrait-chip--top" aria-hidden="true"><span>VERIFIED</span><b>CKA · CKAD</b></div>
            <div class="portrait-chip portrait-chip--bottom" aria-hidden="true"><span>BUILDING WITH</span><b>AWS · Go · RAG</b></div>
            <div class="agent-label"><i></i><span><b>AI Representative</b><small id="orb-status">Listening</small></span></div>
            <button class="chat-launch" id="chat-launch" aria-label="Open AI representative"><span>Ask me anything</span>${icon('arrow')}</button>
          </div>
        </div>
        <div class="hero-index"><span>01</span><div></div><span>05</span></div>
      </section>

      <section class="chat-band" id="chat">
        <div class="chat-heading"><span>Digital representative</span><h2>What would you like to explore?</h2></div>
        <div class="chat-interface">
          <form class="guided-tour" id="guided-tour-form">
            <label for="tour-interest"><b>Build a personal tour</b><small>Tell the AI what you care about; it will choose relevant projects and experience.</small></label>
            <div><input id="tour-interest" maxlength="120" required placeholder="e.g. Kubernetes reliability, AI agents"><button type="submit">Map my tour ${icon('arrow')}</button></div>
          </form>
          <div class="chat-suggestions">
            <button data-prompt="Tell me about your experience">My experience</button>
            <button data-prompt="Show me Kubernetes and cloud projects">Cloud projects</button>
            <button data-prompt="What AI projects have you built?">AI projects</button>
            <button data-prompt="I want to hire you">Hiring</button>
          </div>
          <div class="messages" id="messages">
            <div class="message assistant"><span>AI</span><p>Hey! Welcome. I'm Kowshik's AI representative. Are you here to explore his projects, experience, or discuss an opportunity?</p></div>
          </div>
          <form class="chat-form" id="chat-form">
            <input id="chat-input" maxlength="1500" placeholder="Ask about projects, experience, or opportunities..." autocomplete="off">
            <button type="submit" aria-label="Send message">${icon('arrow')}</button>
          </form>
        </div>
      </section>

      <section class="about-section" id="about">
        <div class="section-label"><span>01</span><p>Profile</p></div>
        <div class="about-copy">
          <p class="eyebrow">About</p>
          <h2>Engineering systems that are <em>scalable, reliable, and intelligent.</em></h2>
          <p>I am a Computer Science and Engineering graduate from CMR Institute of Technology, Bengaluru, currently working as an Automation Engineer Intern at Guidewire. My focus spans software engineering, cloud platforms, DevOps, and agentic AI applications.</p>
          <div class="profile-facts">
            <div><span>Education</span><b>CMR Institute of Technology</b><small>BE CSE · CGPA 9.03</small></div>
            <div><span>Based in</span><b>${p.location}</b><small>Open to remote collaboration</small></div>
          </div>
        </div>
      </section>

      <section class="work-section" id="work">
        <div class="section-heading"><div><p class="eyebrow">Projects · searchable GitHub catalog</p><h2>Find work by what interests you.</h2></div><a href="${safeUrl(p.github_url)}" target="_blank" rel="noreferrer">Open GitHub ${icon('arrow')}</a></div>
        <div class="project-controls">
          <div class="project-filters" id="project-filters"></div>
          <label class="project-search"><span aria-hidden="true">⌕</span><input id="project-search" type="search" autocomplete="off" placeholder="Search technologies or projects" aria-label="Search projects"></label>
          <span class="project-count" id="project-count"></span>
        </div>
        <div class="project-grid" id="project-grid"></div>
        <button class="project-toggle" id="project-toggle" type="button"></button>
      </section>

      <section class="engineering-lab-section" id="engineering-lab">
        <div class="engineering-lab-heading"><p class="eyebrow">Interactive engineering lab</p><h2>Trace the system.<br>Change the conditions.</h2><p>Explore real project relationships, then test how capacity, latency, and failures behave in a transparent scenario model.</p></div>
        <div id="engineering-lab-content"></div>
      </section>

      <section class="experience-section" id="experience">
        <div class="section-label"><span>02</span><p>Journey</p></div>
        <div class="timeline">
          <p class="eyebrow">Experience</p>
          <h2>Turning complex systems into dependable solutions.</h2>
          ${experience}
        </div>
      </section>

      <section class="certifications-section" id="certifications">
        <div class="section-label"><span>03</span><p>Kubernetes journey</p></div>
        <div class="certifications-content">
          <p class="eyebrow">Proof of practice · path to security</p>
          <div class="certifications-heading">
            <div><h2>Learn. Operate.<br>Secure.</h2><p>A practical progression through Kubernetes application delivery, cluster operations, and security.</p></div>
            <span class="cert-3d-tag"><i></i> Engineering progression</span>
          </div>
          <div class="engineering-path" aria-label="Kubernetes learning progression">
            <article class="engineering-path-step is-complete"><span class="path-step-number">01</span><div class="path-step-icon">⌘</div><span class="path-step-state">VERIFIED</span><h3>Build applications</h3><p>CKAD · Workloads, configuration, services, and application troubleshooting.</p></article>
            <div class="engineering-path-link" aria-hidden="true"><i></i></div>
            <article class="engineering-path-step is-complete"><span class="path-step-number">02</span><div class="path-step-icon">⌁</div><span class="path-step-state">VERIFIED</span><h3>Operate clusters</h3><p>CKA · Cluster architecture, scheduling, networking, storage, and maintenance.</p></article>
            <div class="engineering-path-link is-next" aria-hidden="true"><i></i></div>
            <article class="engineering-path-step is-next"><span class="path-step-number">03</span><div class="path-step-icon">◇</div><span class="path-step-state">NEXT CHALLENGE</span><h3>Secure workloads</h3><p>CKS · Runtime security, hardening, supply-chain security, and threat detection.</p></article>
          </div>
          <div class="certification-badges">${certifications}</div>
          <div class="cert-goal-callout"><span class="cert-goal-mark">CKS</span><div><span>NEXT LEARNING GOAL</span><h3>Certified Kubernetes Security Specialist</h3><p>Building toward deeper Kubernetes security expertise. This is a goal, not a completed certification.</p></div></div>
          <div class="cert-ai-panel">
            <div class="cert-ai-heading"><div><span class="cert-ai-spark" aria-hidden="true">✦</span><div><b>Journey guide · AI</b><p>Explore how your verified credentials connect to your next challenge.</p></div></div><button class="cert-ai-button" type="button" id="cert-ai-button">Explain my path ${icon('arrow')}</button></div>
            <div class="cert-ai-response" id="cert-ai-response" aria-live="polite">Your CKA and CKAD evidence is ready. Ask the AI guide for a tailored CKS learning path.</div>
          </div>
        </div>
      </section>

      <section class="skills-section">
        <div class="section-label"><span>04</span><p>Capabilities</p></div>
        <div class="skills-content"><p class="eyebrow">Technical stack</p><h2>Tools for building across the stack.</h2><div class="skill-grid">${skillGroups}</div></div>
      </section>

      <section class="opportunity-section" id="opportunity">
        <div class="opportunity-orb"><div></div></div>
        <div class="opportunity-copy">
          <p class="eyebrow">Open to opportunities</p>
          <h2>Have a meaningful problem to solve?</h2>
          <p>For software engineering, cloud and DevOps consulting, AI/automation projects, startup collaboration, or a new team opportunity.</p>
        </div>
        <form class="opportunity-form" id="opportunity-form">
          <div class="form-grid">
            <label>Name<input name="name" maxlength="120" placeholder="Your name"></label>
            <label>Email<input name="email" type="email" maxlength="254" placeholder="you@company.com"></label>
            <label>Opportunity<select name="category"><option value="freelance">Freelance project</option><option value="hiring">Hiring opportunity</option><option value="collaboration">Technical collaboration</option><option value="startup">Startup opportunity</option><option value="cloud">Cloud / DevOps consulting</option><option value="other">Other</option></select></label>
            <label>Budget / Timeline<div class="split"><input name="budget" placeholder="Budget"><input name="timeline" placeholder="Timeline"></div></label>
          </div>
          <label>Project details<textarea name="requirement" required maxlength="3000" rows="4" placeholder="Tell me what you are building and what outcome matters most..."></textarea></label>
          <label class="consent"><input name="consented" type="checkbox" value="true" required><span>I consent to storing these details so Kowshik can respond.</span></label>
          <button class="primary-button" type="submit">Send opportunity ${icon('arrow')}</button>
          <p class="form-status" id="form-status"></p>
        </form>
      </section>
    </main>

    <footer id="connect" class="site-footer">
      <div class="footer-glow" aria-hidden="true"></div>
      <div class="footer-main">
        <div class="footer-brand-block">
          <a class="footer-brand" href="#top" aria-label="Back to top"><span>KB</span><b>H</b></a>
          <p class="footer-overline">ENGINEER · BUILDER · CONTINUOUS LEARNER</p>
          <h2>Let's build something<br><em>that matters.</em></h2>
          <p class="footer-summary">Software engineering, cloud-native platforms, DevOps automation and agentic AI — grounded in curiosity and built for real-world impact.</p>
          <a class="footer-contact" href="mailto:${escapeHtml(p.email)}">Start a conversation ${icon('arrow')}</a>
        </div>
        <div class="footer-connect">
          <span class="footer-overline">FIND ME AROUND THE WEB</span>
          <div class="footer-links">
            <a href="${safeUrl(p.github_url)}" target="_blank" rel="noreferrer">${icon('github')}<span>GitHub</span><small>Code & experiments ↗</small></a>
            <a href="${safeUrl(p.linkedin_url)}" target="_blank" rel="noreferrer">${icon('linkedin')}<span>LinkedIn</span><small>Professional network ↗</small></a>
            <a href="${safeUrl(p.leetcode_url)}" target="_blank" rel="noreferrer"><b class="footer-link-mark">⌘</b><span>LeetCode</span><small>Problem solving ↗</small></a>
            <a href="mailto:${escapeHtml(p.email)}">${icon('mail')}<span>Email</span><small>Direct contact ↗</small></a>
          </div>
          <div class="footer-location"><i></i> Based in ${escapeHtml(p.location)} <span>·</span> Open to meaningful opportunities</div>
        </div>
      </div>
      <div class="footer-bottom"><span>© ${new Date().getFullYear()} KOWSHIK B H. ALL RIGHTS RESERVED.</span><span>Designed with intent. Engineered with care.</span></div>
    </footer>
    <aside class="kowshik-agent" id="kowshik-agent" aria-label="Kowshik AI guide" aria-live="polite">
      <button class="agent-dismiss" id="agent-dismiss" type="button" aria-label="Dismiss AI guide">×</button>
      <div class="agent-nudge">
        <img src="/kowshik-portrait.webp" alt="" loading="lazy">
        <div class="agent-nudge-copy"><span class="agent-nudge-kicker"><i></i> KOWSHIK'S AI GUIDE · ONLINE</span><p id="agent-nudge-question">Curious how I turn Kubernetes concepts into working systems?</p></div>
      </div>
      <div class="agent-nudge-actions"><button class="agent-ask" id="agent-ask" type="button">Let's explore <span>↗</span></button><button class="agent-later" id="agent-later" type="button">Maybe later</button></div>
    </aside>
    <button class="back-to-top" id="back-to-top" type="button" aria-label="Back to top">↑<span>TOP</span></button>
  `
  renderProjectFilters()
  renderProjectResults()
  const engineeringLab = document.querySelector<HTMLElement>('#engineering-lab-content')
  if (engineeringLab) mountEngineeringLab(engineeringLab, state.projects, state.skills)
  initializeHeroScene()
  cleanupPortraitTilt = initializePortraitTilt()
  bindInteractions()
}

function initializePortraitTilt() {
  const host = document.querySelector<HTMLElement>('#representative')
  const card = document.querySelector<HTMLElement>('#portrait-card')
  if (!host || !card) return null

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onPointerMove = (event: PointerEvent) => {
    if (motionPreference.matches || event.pointerType === 'touch') return
    const bounds = host.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5) * 2
    const y = ((event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5) * 2
    card.style.setProperty('--portrait-rotate-x', `${-y * 7}deg`)
    card.style.setProperty('--portrait-rotate-y', `${x * 9}deg`)
  }
  const resetTilt = () => {
    card.style.removeProperty('--portrait-rotate-x')
    card.style.removeProperty('--portrait-rotate-y')
  }
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerleave', resetTilt)

  return () => {
    host.removeEventListener('pointermove', onPointerMove)
    host.removeEventListener('pointerleave', resetTilt)
  }
}

function setOrbStatus(status: string) {
  state.orbState = status
  document.querySelector('#orb-status')!.textContent = status
  document.querySelector('#representative')?.setAttribute('data-state', status)
  document.querySelector('#certification-visual')?.setAttribute('data-ai-state', status)
  updateHeroMood(status)
}

async function sendMessage(message: string, displayMessage = message) {
  const messages = document.querySelector('#messages')!
  const isCertificationQuestion = /\b(certification|credentials?|cka|ckad|cks|kubernetes security)\b/i.test(message)
  const certificationAnswer = isCertificationQuestion
    ? document.querySelector<HTMLDivElement>('#cert-ai-response')
    : null
  if (certificationAnswer) certificationAnswer.textContent = 'The AI guide is connecting verified credentials to the next learning goal...'
  messages.insertAdjacentHTML('beforeend', `<div class="message visitor"><span>You</span><p>${escapeHtml(displayMessage)}</p></div>`)
  const pendingId = `assistant-pending-${crypto.randomUUID()}`
  messages.insertAdjacentHTML('beforeend', `<div class="message assistant message-pending" id="${pendingId}" role="status"><span>AI</span><p><i></i><i></i><i></i><small>Thinking through your question…</small></p></div>`)
  setOrbStatus('Thinking')
  const input = document.querySelector<HTMLInputElement>('#chat-input')!
  const tourInput = document.querySelector<HTMLInputElement>('#tour-interest')
  const tourButton = document.querySelector<HTMLButtonElement>('#guided-tour-form button[type="submit"]')
  input.disabled = true
  const sendButton = document.querySelector<HTMLButtonElement>('#chat-form button[type="submit"]')
  if (sendButton) sendButton.disabled = true
  if (tourInput) tourInput.disabled = true
  if (tourButton) tourButton.disabled = true
  try {
    const response = await fetch(`${API}/chat/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, session_key: state.sessionKey }),
    })
    const data: ChatResponse = await response.json()
    if (!response.ok) throw new Error(`chat-http-${response.status}`)
    state.sessionKey = data.session_key || state.sessionKey
    const answer = data.answer || 'I could not prepare a response for that request.'
    const aiNotice = data.ai_status === 'fallback'
      ? 'The live AI model is temporarily unavailable; this answer uses verified portfolio information.'
      : data.ai_status === 'local'
        ? 'The live AI model is not configured; this answer uses verified portfolio information.'
        : ''
    document.getElementById(pendingId)?.remove()
    messages.insertAdjacentHTML('beforeend', assistantMessage(answer, aiNotice))
    const latestAnswer = messages.querySelector<HTMLElement>('.message.assistant:last-of-type')
    latestAnswer?.classList.add('latest-answer')
    if (certificationAnswer) {
      certificationAnswer.innerHTML = `${aiNotice ? `<p class="message-status">${escapeHtml(aiNotice)}</p>` : ''}${renderMarkdown(answer)}`
    }
    if (data.projects?.length) {
      messages.insertAdjacentHTML('beforeend', `<div class="chat-projects">${data.projects.slice(0, 3).map((project: Project) => {
        const url = safeUrl(project.repository_url)
        return `<a href="${url || '#work'}" target="_blank" rel="noreferrer">${escapeHtml(project.name)} ↗</a>`
      }).join('')}</div>`)
    }
    setOrbStatus('Responding')
  } catch (error) {
    const isConfigurationError = error instanceof Error && error.message === 'chat-http-503'
    const failureMessage = isConfigurationError
      ? 'The live AI provider is not configured correctly. Check the backend provider, model, and API key settings.'
      : 'The chat service could not be reached. Check that Django is running and the frontend API URL is correct, then try again.'
    console.warn('Portfolio chat request failed.', error)
    document.getElementById(pendingId)?.remove()
    messages.insertAdjacentHTML('beforeend', assistantMessage(failureMessage))
    if (certificationAnswer) certificationAnswer.textContent = failureMessage
    setOrbStatus('Listening')
  } finally {
    document.getElementById(pendingId)?.remove()
    input.disabled = false
    if (sendButton) sendButton.disabled = false
    if (tourInput) tourInput.disabled = false
    if (tourButton) tourButton.disabled = false
    input.focus()
    messages.scrollTop = messages.scrollHeight
    const answerToReveal = messages.querySelector<HTMLElement>('.message.assistant:last-of-type')
    answerToReveal?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => setOrbStatus('Listening'), 1200)
  }
}

function escapeHtml(value: string) {
  const element = document.createElement('div')
  element.textContent = value
  return element.innerHTML
}

function renderMarkdown(content: string) {
  const html = marked.parse(content, { gfm: true, breaks: true, async: false })
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } })
}

function assistantMessage(content: string, notice = '') {
  const status = notice ? `<p class="message-status" role="status">${escapeHtml(notice)}</p>` : ''
  return `<div class="message assistant"><span>AI</span><div class="message-content">${status}${renderMarkdown(content)}</div></div>`
}

function bindInteractions() {
  document.querySelector('.menu-toggle')?.addEventListener('click', () => {
    document.querySelector('.nav-links')?.classList.toggle('open')
  })
  document.querySelectorAll('.nav-links a').forEach(link => link.addEventListener('click', () => document.querySelector('.nav-links')?.classList.remove('open')))
  document.querySelector('#chat-launch')?.addEventListener('click', () => document.querySelector('#chat')?.scrollIntoView({ behavior: 'smooth' }))
  const agentNudge = document.querySelector<HTMLElement>('#kowshik-agent')
  const agentQuestion = document.querySelector<HTMLElement>('#agent-nudge-question')
  const agentPrompts = [
    { question: 'Curious how I turn Kubernetes concepts into reliable systems?', prompt: 'Show me how my Kubernetes and cloud-native experience connects to real engineering work.' },
    { question: 'Want to see how an AI agent can do more than just answer questions?', prompt: 'Explain my agentic AI and RAG projects, including what makes them useful.' },
    { question: 'Ever wondered what platform engineering looks like behind the scenes?', prompt: 'Explore my platform engineering, IDP, automation, and developer productivity interests.' },
    { question: 'Should we explore the projects that taught me the most?', prompt: 'Give me a guided tour of my most interesting projects and the engineering decisions behind them.' },
  ]
  let agentPromptIndex = Math.floor(Math.random() * agentPrompts.length)
  let agentDismissed = false
  let agentShown = false
  const showAgentNudge = () => {
    if (!agentNudge || agentDismissed || agentShown) return
    agentShown = true
    if (agentQuestion) agentQuestion.textContent = agentPrompts[agentPromptIndex].question
    agentNudge.classList.add('is-visible')
    window.setTimeout(() => agentNudge?.classList.remove('is-visible'), 18000)
  }
  const nudgeDelay = 8500 + Math.floor(Math.random() * 6500)
  window.setTimeout(showAgentNudge, nudgeDelay)
  let nudgeScrollTriggered = false
  window.addEventListener('scroll', () => {
    if (!nudgeScrollTriggered && window.scrollY > 420) {
      nudgeScrollTriggered = true
      if (!agentShown) showAgentNudge()
    }
  }, { passive: true })
  document.querySelector('#agent-dismiss')?.addEventListener('click', () => {
    agentDismissed = true
    agentNudge?.classList.remove('is-visible')
  })
  document.querySelector('#agent-later')?.addEventListener('click', () => {
    agentNudge?.classList.remove('is-visible')
    agentPromptIndex = (agentPromptIndex + 1) % agentPrompts.length
    if (agentQuestion) agentQuestion.textContent = agentPrompts[agentPromptIndex].question
    window.setTimeout(() => {
      if (!agentDismissed && agentNudge) agentNudge.classList.add('is-visible')
    }, 26000)
  })
  document.querySelector('#agent-ask')?.addEventListener('click', () => {
    const prompt = agentPrompts[agentPromptIndex].prompt
    agentNudge?.classList.remove('is-visible')
    document.querySelector('#chat')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => sendMessage(prompt, 'Explore this with me'), 650)
  })
  const backToTop = document.querySelector<HTMLButtonElement>('#back-to-top')
  const updateBackToTop = () => backToTop?.classList.toggle('is-visible', window.scrollY > 420)
  window.addEventListener('scroll', updateBackToTop, { passive: true })
  updateBackToTop()
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
  document.querySelector<HTMLButtonElement>('#cert-ai-button')?.addEventListener('click', () => {
    sendMessage('Explain how my verified CKA and CKAD credentials connect to my next CKS goal.')
  })
  document.querySelector<HTMLFormElement>('#guided-tour-form')?.addEventListener('submit', event => {
    event.preventDefault()
    const input = document.querySelector<HTMLInputElement>('#tour-interest')
    const interest = input?.value.trim()
    if (!input || !interest) {
      input?.focus()
      return
    }
    const message = `Create a guided portfolio tour focused on these visitor interests: ${interest}. Select up to three relevant projects and experience items from verified evidence, sequence them, and briefly explain why each fits.`
    input.value = ''
    sendMessage(message, `Build my tour around: ${interest}`)
  })
  const search = document.querySelector<HTMLInputElement>('#project-search')
  search?.addEventListener('input', () => {
    state.projectQuery = search.value
    renderProjectResults()
    observeProjectCards()
  })
  document.querySelector('#project-filters')?.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-category]')
    if (!button) return
    state.projectCategory = button.dataset.category || 'All'
    state.showAllProjects = false
    renderProjectFilters()
    renderProjectResults()
    observeProjectCards()
  })
  document.querySelector('#project-toggle')?.addEventListener('click', () => {
    state.showAllProjects = !state.showAllProjects
    renderProjectResults()
    observeProjectCards()
  })
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => {
    const input = document.querySelector<HTMLInputElement>('#chat-input')!
    input.value = button.getAttribute('data-prompt') || ''
    sendMessage(input.value)
    input.value = ''
  }))
  document.querySelector<HTMLFormElement>('#chat-form')?.addEventListener('submit', event => {
    event.preventDefault()
    const input = document.querySelector<HTMLInputElement>('#chat-input')!
    const message = input.value.trim()
    if (!message) return
    input.value = ''
    sendMessage(message)
  })
  document.querySelector<HTMLFormElement>('#opportunity-form')?.addEventListener('submit', async event => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const status = document.querySelector('#form-status')!
    const formData = new FormData(form)
    const payload: Record<string, string | boolean> = Object.fromEntries(
      [...formData.entries()].map(([key, value]) => [key, String(value)])
    )
    payload.consented = formData.has('consented')
    status.textContent = 'Sending...'
    try {
      const response = await fetch(`${API}/opportunities/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error('Unable to submit')
      status.textContent = 'Thank you. Your opportunity was submitted successfully.'
      form.reset()
    } catch {
      status.textContent = 'The opportunity service is offline. Please email kowshikbh18@gmail.com.'
    }
  })

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('visible')
    })
  }, { threshold: 0.12 })
  document.querySelectorAll('.reveal, .timeline-item, .skill-group, .cert-stage, .cert-goal-callout, .cert-ai-panel, .about-copy, .opportunity-copy, .opportunity-form, .engineering-lab-heading, .lab-panel, .section-heading, .certifications-heading, .engineering-path-step, .footer-brand-block, .footer-connect').forEach(element => observer.observe(element))
  observeProjectCards()
}

function renderProjectFilters() {
  const container = document.querySelector('#project-filters')
  if (!container) return
  const categories = [...new Set(state.projects.map(projectCategory))].sort()
  const options = ['All', ...categories]
  container.innerHTML = options.map(category =>
    `<button type="button" data-category="${escapeHtml(category)}" class="${state.projectCategory === category ? 'active' : ''}" aria-pressed="${state.projectCategory === category}">${escapeHtml(category)}</button>`
  ).join('')
}

let projectObserver: IntersectionObserver | null = null
function observeProjectCards() {
  if (!projectObserver) {
    projectObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible')
          projectObserver?.unobserve(entry.target)
        }
      })
    }, { threshold: 0.08 })
  }
  document.querySelectorAll('.project-card:not(.visible)').forEach(element => projectObserver?.observe(element))
}

render()
loadData()
