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
  if (!host || host.querySelector('.ai-capability-story')) return
  const section = document.createElement('section')
  section.className = 'ai-capability-story reveal'
  section.innerHTML = `
    <div class="ai-capability-heading">
      <span class="eyebrow">AI ENGINEERING · PRACTICAL TOOLKIT</span>
      <h3>From model calls to systems that can act.</h3>
      <p>A clear view of the AI stack Kowshik has worked with and the areas he is actively exploring.</p>
    </div>
    <div class="ai-capability-columns">
      <article class="ai-capability-card ai-capability-card--built">
        <span class="ai-capability-status">IMPLEMENTED / HANDS-ON</span>
        <h4>Building blocks</h4>
        <div class="ai-capability-tags">
          <span>LangChain</span><span>LangGraph</span><span>FastAPI</span><span>MCP</span>
          <span>RAG pipelines</span><span>Tool calling</span><span>Ollama</span><span>Llama</span>
          <span>Prompt design</span><span>PostgreSQL knowledge retrieval</span>
        </div>
        <p>Agent workflows, API integrations, retrieval-backed applications and local model experimentation.</p>
      </article>
      <article class="ai-capability-card ai-capability-card--explore">
        <span class="ai-capability-status">EXPLORING / DEEPENING</span>
        <h4>Production AI systems</h4>
        <div class="ai-capability-tags">
          <span>Amazon Bedrock</span><span>Guardrails</span><span>LangSmith</span>
          <span>Tracing & evaluation</span><span>Embeddings</span><span>Vector search</span>
          <span>Agent security</span>
        </div>
        <p>Model governance, evaluation, observability and secure agent infrastructure.</p>
      </article>
    </div>`
  host.append(section)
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
  if (document.querySelector('#kowshik-companion')) return
  const companion = document.createElement('aside')
  companion.id = 'kowshik-companion'
  companion.className = 'kowshik-companion'
  companion.setAttribute('aria-label', 'Kowshik AI portfolio guide')
  const question = questionBank[Math.floor(Math.random() * questionBank.length)]
  companion.innerHTML = `
    <button class="companion-close" type="button" aria-label="Dismiss guide">×</button>
    <div class="companion-head">
      <img src="/kowshik-portrait.webp" alt="Kowshik B H" loading="lazy">
      <div><span class="companion-kicker"><i></i> KOWSHIK.AI · PORTFOLIO GUIDE</span>
      <strong>Hey, curious visitor.</strong><p>${question.text}</p></div>
    </div>
    <div class="companion-actions">
      <button class="companion-primary" type="button">Explore with AI <span>↗</span></button>
      <button class="companion-later" type="button">Maybe later</button>
    </div>`
  document.body.append(companion)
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
    if (action === 'resume') askPortfolio('Act as a recruiter assistant. Prepare a concise, evidence-based recruiter brief about Kowshik’s education, Guidewire experience, technical strengths, verified CKA and CKAD credentials, and relevant projects. Do not invent a downloadable resume link.')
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
  const selectors = '.section-heading,.timeline-item,.skill-group,.project-card,.credential-card,.engineering-path-step,.ai-capability-story,.ai-capability-card,.footer-brand-block,.footer-connect'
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
