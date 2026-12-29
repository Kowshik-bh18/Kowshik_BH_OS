import './portfolio-enhancements.css'
const questionBank = [
  { text: 'Want to see how I build Kubernetes platforms and automate deployments?', prompt: 'Walk me through Kowshik’s Kubernetes, cloud and DevOps experience with concrete portfolio evidence.' },
  { text: 'Curious how I use AI agents beyond a basic chatbot?', prompt: 'Explain Kowshik’s hands-on AI agent engineering skills, including LangGraph, MCP, RAG and tool orchestration. Distinguish implemented work from explored technologies.' },
  { text: 'Looking for an engineer who can connect AI with real systems?', prompt: 'Give me a recruiter-focused overview of Kowshik’s software, cloud, DevOps and AI experience.' },
  { text: 'Want to explore a project and the engineering decisions behind it?', prompt: 'Show me Kowshik’s strongest projects and explain their architecture, trade-offs and technologies using verified information.' },
]
let companionShown = false
let revealObserver: IntersectionObserver | null = null
const observedRevealElements = new WeakSet<Element>()

function askPortfolio(prompt: string) {
  const input = document.querySelector<HTMLInputElement>('#chat-input')
  const form = document.querySelector<HTMLFormElement>('#chat-form')
  const chat = document.querySelector<HTMLElement>('#chat')
  if (!input || !form || !chat) return
  input.value = prompt
  chat.scrollIntoView({ behavior: 'smooth', block: 'start' })
  window.setTimeout(() => form.requestSubmit(), 450)
}

function addAiSkillStory() {
  const host = document.querySelector<HTMLElement>('.skills-content')
  if (!host || host.querySelector('.engineering-stack')) return
  host.querySelector('.skill-grid')?.setAttribute('hidden', 'true')
  const section = document.createElement('section')
  section.className = 'engineering-stack reveal'
  const groups = [
    {
      number: '01', title: 'AI & agent engineering', note: 'From retrieval to tool-using workflows',
      tone: 'ai', skills: [
        ['LangChain','langchain','Applied'],['LangGraph','langgraph','Applied'],['RAG','','Applied'],
        ['MCP','modelcontextprotocol','Working knowledge'],['Prompt engineering','', 'Applied'],
        ['Ollama','ollama','Hands-on'],['Amazon Bedrock','amazonwebservices','Working knowledge'],
        ['LangSmith','langchain','Exploring'],['AgentCore','amazonwebservices','Exploring']
      ]
    },
    {
      number: '02', title: 'Cloud-native & platform', note: 'Operating, automating and shipping infrastructure',
      tone: 'cloud', skills: [
        ['Kubernetes','kubernetes','Certified · CKA / CKAD'],['Docker','docker','Hands-on'],
        ['AWS','amazonwebservices','Hands-on'],['Terraform','terraform','Working knowledge'],
        ['GitHub Actions','githubactions','Hands-on'],['Linux','linux','Hands-on']
      ]
    },
    {
      number: '03', title: 'Backend & data', note: 'Building APIs and dependable application services',
      tone: 'backend', skills: [
        ['Python','python','Hands-on'],['Java','openjdk','Working knowledge'],
        ['JavaScript','javascript','Hands-on'],['Go','go','Working knowledge'],
        ['Django','django','Hands-on'],['FastAPI','fastapi','Hands-on'],
        ['PostgreSQL','postgresql','Hands-on'],['MySQL','mysql','Working knowledge']
      ]
    }
  ]
  const icon = (slug: string, name: string) => slug
    ? `<img loading="lazy" src="https://cdn.simpleicons.org/${slug}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><span class="stack-icon-fallback" aria-hidden="true">${name.slice(0,2).toUpperCase()}</span>`
    : `<span class="stack-icon-fallback stack-icon-fallback--text" aria-hidden="true">${name.slice(0,2).toUpperCase()}</span>`
  section.innerHTML = `
    <div class="stack-intro">
      <div><span class="stack-kicker">THE ENGINEERING TOOLBOX / 2026</span><h3>Tools are only the start.<br><em>Systems are the craft.</em></h3></div>
      <p>A practical map of the technologies used across software, cloud-native engineering and AI. Labels distinguish hands-on work from working knowledge and active exploration.</p>
    </div>
    <div class="stack-groups">
      ${groups.map(group => `
        <article class="stack-group stack-group--${group.tone}">
          <header><span>${group.number} / CAPABILITY</span><h4>${group.title}</h4><p>${group.note}</p></header>
          <div class="stack-items">${group.skills.map(([name,slug,level]) => `
            <div class="stack-item">
              <div class="stack-logo">${icon(slug,name)}</div>
              <div class="stack-item-copy"><b>${name}</b><small>${level}</small></div>
              <span class="stack-item-arrow" aria-hidden="true">↗</span>
            </div>`).join('')}
          </div>
        </article>`).join('')}
    </div>
    <div class="stack-footnote"><span class="stack-footnote-dot"></span>Skill labels describe experience, not a percentage score. Certifications are shown separately as verified credentials.</div>`
  host.append(section)
}

function addHeroBanner() {
  const hero = document.querySelector<HTMLElement>('.hero-section')
  const grid = hero?.querySelector<HTMLElement>('.hero-grid')
  if (!hero || !grid || hero.querySelector('.hero-banner-frame')) return
  const frame = document.createElement('div')
  frame.className = 'hero-banner-frame reveal'
  frame.innerHTML = '<img class="hero-banner-image" src="/kowshik-banner.webp" alt="Kowshik B H — Software Developer, Cloud, DevOps, Platform and AI" fetchpriority="high"><span class="hero-banner-caption">ENGINEERING / CLOUD-NATIVE / APPLIED AI</span>'
  frame.querySelector('img')?.addEventListener('error', () => frame.remove(), { once: true })
  hero.insertBefore(frame, grid)
  const name = document.querySelector<HTMLElement>('.hero-copy h1')
  const headline = document.querySelector<HTMLElement>('.hero-copy h2')
  if (name) name.classList.add('hero-banner-redundant')
  if (headline) headline.classList.add('hero-banner-redundant')
}

function addVisitorModes() {
  const suggestions = document.querySelector<HTMLElement>('.chat-suggestions')
  if (!suggestions || suggestions.querySelector('.visitor-mode-chip')) return
  const modes = [
    ['Recruiter view', 'Give me a concise recruiter-focused introduction to Kowshik, his experience, verified certifications and strongest projects.'],
    ['Engineer view', 'Explore Kowshik’s engineering depth: Kubernetes, AWS, Terraform, platform engineering and system design.'],
    ['AI builder view', 'Explore Kowshik’s AI engineering work: agents, LangGraph, MCP, RAG, model integrations and reliability.'],
    ['Collaborate', 'I would like to collaborate with Kowshik. Help me understand his interests and how to start a conversation.'],
  ]
  modes.forEach(([label, prompt]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'visitor-mode-chip'
    button.textContent = label
    button.addEventListener('click', () => askPortfolio(prompt))
    suggestions.append(button)
  })
}

function addCompanion() {
  const companion = document.querySelector<HTMLElement>('#kowshik-agent')
  if (!companion || companion.dataset.enhanced === 'true') return
  companion.dataset.enhanced = 'true'
  companion.classList.add('kowshik-companion')
  const question = questionBank[Math.floor(Math.random() * questionBank.length)]
  const questionNode = companion.querySelector<HTMLElement>('#agent-nudge-question')
  if (questionNode) questionNode.textContent = question.text
  companion.querySelector('.agent-dismiss')?.classList.add('companion-close')
  companion.querySelector('.agent-nudge')?.classList.add('companion-head')
  companion.querySelector('.agent-nudge-kicker')?.classList.add('companion-kicker')
  companion.querySelector('.agent-ask')?.classList.add('companion-primary')
  companion.querySelector('.agent-later')?.classList.add('companion-later')

  const dismiss = () => {
    companion.classList.remove('is-visible')
    try { sessionStorage.setItem('kbh-companion-dismissed', '1') } catch { /* storage may be disabled */ }
  }
  companion.querySelector('.companion-close')?.addEventListener('click', dismiss)
  companion.querySelector('.companion-later')?.addEventListener('click', dismiss)
  companion.querySelector('.companion-primary')?.addEventListener('click', () => {
    dismiss()
    askPortfolio(question.prompt)
  })
  const show = () => {
    if (companionShown || window.scrollY < 260) return
    companionShown = true
    companion.classList.add('is-visible')
  }
  let dismissed = false
  try { dismissed = sessionStorage.getItem('kbh-companion-dismissed') === '1' } catch { /* storage may be disabled */ }
  if (!dismissed) {
    window.addEventListener('scroll', show, { passive: true })
    window.setTimeout(() => {
      if (window.scrollY > 260) show()
    }, 1800 + Math.floor(Math.random() * 4200))
  }
}

function addResumeAndCollaborationActions() {
  const chat = document.querySelector<HTMLElement>('.chat-interface')
  if (!chat || chat.querySelector('.chat-intent-actions')) return
  const actions = document.createElement('div')
  actions.className = 'chat-intent-actions'
  actions.innerHTML = `
    <button type="button" data-chat-action="resume"><span>01</span><b>Recruiter brief</b><small>Summarise experience and strengths</small></button>
    <button type="button" data-chat-action="projects"><span>02</span><b>Project deep dive</b><small>Explore architecture and trade-offs</small></button>
    <button type="button" data-chat-action="collab"><span>03</span><b>Start collaboration</b><small>Discuss an idea or opportunity</small></button>`
  actions.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-chat-action]')
    if (!button) return
    const action = button.dataset.chatAction
    if (action === 'resume') askPortfolio('Prepare a recruiter-ready profile brief from Kowshik’s verified resume: education, Guidewire and Edufu internships, technical skills, CKA and CKAD certifications, projects and research publication. Keep it concise, factual and distinguish hands-on experience from familiarity.')
    if (action === 'projects') askPortfolio('Give me a guided deep dive into Kowshik’s most relevant projects. Explain the problem, architecture, technology choices and trade-offs using only verified portfolio details.')
    if (action === 'collab') {
      const category = document.querySelector<HTMLSelectElement>('#opportunity-form select[name="category"]')
      if (category) category.value = 'collaboration'
      document.querySelector('#opportunity')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })
  chat.append(actions)
}

function revealOnScroll() {
  const selectors = '.section-heading,.engineering-stack,.timeline-item,.skill-group,.project-card,.credential-card,.engineering-path-step,.ai-capability-story,.ai-capability-card,.footer-brand-block,.footer-connect'
  const elements = document.querySelectorAll<HTMLElement>(selectors)
  if (!('IntersectionObserver' in window)) {
    elements.forEach(element => element.classList.add('visible'))
    return
  }
  if (!revealObserver) revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('visible')
      revealObserver?.unobserve(entry.target)
    })
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' })
  elements.forEach(element => {
    if (observedRevealElements.has(element)) return
    observedRevealElements.add(element)
    revealObserver?.observe(element)
  })
}

function enhance() {
  addAiSkillStory()
  addVisitorModes()
  addResumeAndCollaborationActions()
  addCompanion()
  revealOnScroll()
}

function boot() {
  const root = document.querySelector('#app')
  if (!root) return
  const observer = new MutationObserver(() => enhance())
  observer.observe(root, { childList: true, subtree: true })
  enhance()
  window.addEventListener('load', enhance, { once: true })
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true })
else boot()
