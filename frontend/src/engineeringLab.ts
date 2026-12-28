import { simulateScenario, type ScenarioInput, type ScenarioOutcome, type ScenarioResult } from './whatIfModel'

type LabProject = {
  id?: number
  slug?: string
  name: string
  description: string
  repository_url?: string
  technologies?: string[]
  topics?: string[]
  readme?: string
}

type LabSkill = {
  name: string
  category: string
}

type Technology = {
  name: string
  projectCount: number
}

type ProjectMatcher = (project: LabProject, technology: string) => boolean

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] || character)
}

function normalized(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim()
}

function createProjectMatcher(projects: LabProject[]): ProjectMatcher {
  const signals = new Map<LabProject, { metadata: Set<string>; corpus: string }>()
  projects.forEach(project => {
    signals.set(project, {
      metadata: new Set(
        [...(project.technologies || []), ...(project.topics || [])].map(normalized),
      ),
      corpus: ` ${normalized([
        project.name,
        project.description,
        project.readme || '',
      ].join(' '))} `,
    })
  })

  return (project, technology) => {
    const key = normalized(technology)
    const projectSignals = signals.get(project)
    if (!projectSignals || !key) return false
    if (projectSignals.metadata.has(key)) return true
    return key.length >= 3 && projectSignals.corpus.includes(` ${key} `)
  }
}

function safeRepositoryUrl(value?: string) {
  try {
    const url = new URL(value || '')
    return url.protocol === 'https:' ? escapeHtml(url.toString()) : ''
  } catch {
    return ''
  }
}

function isProfileRepository(project: LabProject) {
  const compact = (value: string) => normalized(value).replace(/\s/g, '')
  if (compact(project.name) === 'kowshikbh18' || compact(project.slug || '') === 'kowshikbh18') {
    return true
  }
  try {
    const segments = new URL(project.repository_url || '').pathname.split('/').filter(Boolean)
    return segments.length > 1 && compact(segments[0]) === compact(segments[1])
  } catch {
    return false
  }
}

function collectTechnologies(projects: LabProject[], skills: LabSkill[], matches: ProjectMatcher) {
  const names = new Map<string, string>()
  const add = (value: string) => {
    const label = value.trim()
    if (!label) return
    const key = normalized(label)
    if (key && !names.has(key)) names.set(key, label)
  }

  skills.forEach(skill => add(skill.name))
  projects.forEach(project => {
    ;[...(project.technologies || []), ...(project.topics || [])].forEach(add)
  })

  return [...names.values()]
    .map(name => ({
      name,
      projectCount: projects.filter(project => matches(project, name)).length,
    }))
    .sort((left, right) => right.projectCount - left.projectCount || left.name.localeCompare(right.name))
}

function renderUniverseMap(
  technology: string,
  projects: LabProject[],
  technologies: Technology[],
  matchesTechnology: ProjectMatcher,
) {
  const matches = projects.filter(project => matchesTechnology(project, technology))
  const shown = matches.slice(0, 6)
  const related = technologies
    .filter(item => normalized(item.name) !== normalized(technology))
    .filter(item => shown.some(project => matchesTechnology(project, item.name)))
    .slice(0, 6)
  const height = Math.max(300, Math.max(shown.length, related.length, 1) * 62 + 58)
  const selectedY = height / 2
  const rowY = (index: number, count: number) => height * (index + 1) / (count + 1)
  const edges = shown.map((project, index) => {
    const y = rowY(index, shown.length)
    const projectEdges = related
      .filter(item => matchesTechnology(project, item.name))
      .map(item => {
        const relatedIndex = related.indexOf(item)
        return `<path class="universe-edge universe-edge--soft" d="M 269 ${y} C 340 ${y}, 405 ${rowY(relatedIndex, related.length)}, 471 ${rowY(relatedIndex, related.length)}" />`
      }).join('')
    return `<path class="universe-edge" d="M 119 ${selectedY} C 168 ${selectedY}, 201 ${y}, 251 ${y}" />${projectEdges}`
  }).join('')
  const projectNodes = shown.map((project, index) => {
    const y = rowY(index, shown.length)
    const label = project.name.length > 21 ? `${project.name.slice(0, 20)}…` : project.name
    return `<g class="universe-node universe-node--project">
      <circle cx="260" cy="${y}" r="8" />
      <text x="278" y="${y + 4}">${escapeHtml(label)}</text>
    </g>`
  }).join('')
  const relatedNodes = related.map((item, index) => {
    const y = rowY(index, related.length)
    const label = item.name.length > 17 ? `${item.name.slice(0, 16)}…` : item.name
    return `<g class="universe-node universe-node--related">
      <circle cx="478" cy="${y}" r="7" />
      <text x="496" y="${y + 4}">${escapeHtml(label)}</text>
    </g>`
  }).join('')
  const noMatches = shown.length
    ? ''
    : '<text class="universe-empty" x="340" y="170" text-anchor="middle">No direct project connection found yet</text>'

  return {
    matches,
    svg: `<svg viewBox="0 0 640 ${height}" role="img" aria-label="${escapeHtml(technology)} connected to ${matches.length} portfolio projects">
      <text class="universe-column-label" x="20" y="22">SELECTED TECHNOLOGY</text>
      <text class="universe-column-label" x="235" y="22">PROJECTS</text>
      <text class="universe-column-label" x="450" y="22">RELATED TOOLS</text>
      ${edges}
      <g class="universe-node universe-node--selected">
        <circle cx="72" cy="${selectedY}" r="47" />
        <text x="72" y="${selectedY + 4}" text-anchor="middle">${escapeHtml(technology.length > 15 ? `${technology.slice(0, 14)}…` : technology)}</text>
      </g>
      ${projectNodes}${relatedNodes}${noMatches}
    </svg>`,
  }
}

function mountProjectUniverse(root: HTMLElement, projects: LabProject[], skills: LabSkill[]) {
  const matchesTechnology = createProjectMatcher(projects)
  const technologies = collectTechnologies(projects, skills, matchesTechnology)
    .filter(technology => technology.projectCount > 0)
  if (!technologies.length) {
    root.innerHTML = '<p class="lab-empty">Project and skill data will appear here once the portfolio catalog is available.</p>'
    return
  }

  let selected = technologies[0].name
  const technologyButtons = root.querySelector<HTMLDivElement>('#universe-technologies')!
  const map = root.querySelector<HTMLDivElement>('#universe-map')!
  const results = root.querySelector<HTMLDivElement>('#universe-results')!

  const render = () => {
    technologyButtons.innerHTML = technologies.map(item =>
      `<button type="button" class="universe-tech${normalized(item.name) === normalized(selected) ? ' is-active' : ''}" data-tech="${escapeHtml(item.name)}" aria-pressed="${normalized(item.name) === normalized(selected)}">
        ${escapeHtml(item.name)}<span>${item.projectCount}</span>
      </button>`
    ).join('')

    const graph = renderUniverseMap(selected, projects, technologies, matchesTechnology)
    map.innerHTML = graph.svg
    results.innerHTML = graph.matches.length
      ? `<div class="universe-results-heading"><h4>${escapeHtml(selected)} appears in ${graph.matches.length} ${graph.matches.length === 1 ? 'project' : 'projects'}</h4><span>Connected by repository metadata and text</span></div>
        <div class="universe-project-list">${graph.matches.map(project => {
          const url = safeRepositoryUrl(project.repository_url)
          return `<article class="universe-project">
            <span>${escapeHtml((project.technologies || []).slice(0, 3).join(' · ') || 'Project')}</span>
            <h5>${escapeHtml(project.name)}</h5>
            <p>${escapeHtml(project.description || 'No verified project summary is available yet.')}</p>
            ${url ? `<a href="${url}" target="_blank" rel="noreferrer">Explore repository ↗</a>` : ''}
          </article>`
        }).join('')}</div>`
      : '<p class="lab-empty">No project currently has a direct match for this technology.</p>'
  }

  technologyButtons.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>('[data-tech]')
    if (!button || !technologyButtons.contains(button)) return
    selected = button.dataset.tech || selected
    render()
  })
  render()
}

const outcomeLabels: Record<ScenarioOutcome, string> = {
  healthy: 'Within model bounds',
  outage: 'Service unavailable',
  overloaded: 'Demand exceeds capacity',
  agent_degraded: 'Agent dependency unavailable',
  latency_degraded: 'Latency exceeds target',
}

const incidentMissions = [
  {
    id: 'traffic',
    title: '01 · Traffic surge',
    objective: 'Handle 520 req/s. Scale replicas until modeled capacity covers demand.',
    preset: { replicas: 3, demand: 520, skew: 20, latency: 20, nodeFailure: false, toolFailure: false },
    isComplete: (result: ScenarioResult, _input: ScenarioInput) => result.capacityMarginRps >= 0,
  },
  {
    id: 'node',
    title: '02 · Node failure',
    objective: 'A node is down. Keep capacity above 230 req/s with the remaining nodes.',
    preset: { replicas: 3, demand: 230, skew: 0, latency: 20, nodeFailure: true, toolFailure: false },
    isComplete: (result: ScenarioResult, _input: ScenarioInput) => result.capacityMarginRps >= 0,
  },
  {
    id: 'agent',
    title: '03 · Agent tool outage',
    objective: 'Restore the unavailable tool in the model and confirm core capacity stays healthy.',
    preset: { replicas: 3, demand: 180, skew: 0, latency: 20, nodeFailure: false, toolFailure: true },
    isComplete: (result: ScenarioResult, input: ScenarioInput) =>
      !input.agentToolFailure && result.capacityMarginRps >= 0,
  },
]

function mountScenarioSimulator(root: HTMLElement) {
  let selectedMission: typeof incidentMissions[number] | undefined
  const clearedMissions = new Set<string>()
  const readInput = (): ScenarioInput => ({
    replicas: Number(root.querySelector<HTMLInputElement>('#scenario-replicas')?.value),
    demandRps: Number(root.querySelector<HTMLInputElement>('#scenario-demand')?.value),
    trafficSkewPercent: Number(root.querySelector<HTMLInputElement>('#scenario-skew')?.value),
    networkLatencyMs: Number(root.querySelector<HTMLInputElement>('#scenario-latency')?.value),
    nodeFailure: Boolean(root.querySelector<HTMLInputElement>('#scenario-node-failure')?.checked),
    agentToolFailure: Boolean(root.querySelector<HTMLInputElement>('#scenario-tool-failure')?.checked),
  })

  const update = () => {
    const input = readInput()
    const result = simulateScenario(input)
    root.querySelector('#scenario-replicas-value')!.textContent = String(result.replicas)
    root.querySelector('#scenario-demand-value')!.textContent = `${readInput().demandRps} req/s`
    root.querySelector('#scenario-skew-value')!.textContent = `${readInput().trafficSkewPercent}%`
    root.querySelector('#scenario-latency-value')!.textContent = `${readInput().networkLatencyMs} ms`
    root.querySelector('#scenario-survivors')!.textContent = `${result.survivingReplicas} / ${result.replicas}`
    root.querySelector('#scenario-capacity')!.textContent = `${result.estimatedCapacityRps} req/s`
    root.querySelector('#scenario-margin')!.textContent = `${result.capacityMarginRps >= 0 ? '+' : ''}${result.capacityMarginRps} req/s`
    root.querySelector('#scenario-p95')!.textContent = `${result.estimatedP95Ms} ms`
    const status = root.querySelector<HTMLDivElement>('#scenario-status')!
    status.dataset.outcome = result.outcome
    status.querySelector('strong')!.textContent = outcomeLabels[result.outcome]

    const impacts: string[] = []
    if (result.failedReplicas) impacts.push(`${result.failedReplicas} replica${result.failedReplicas === 1 ? '' : 's'} lost to the assumed node failure.`)
    if (readInput().agentToolFailure) impacts.push('The hypothetical agent tool is unavailable; a recovery or fallback path is needed.')
    if (result.capacityMarginRps < 0) impacts.push(`${Math.abs(result.capacityMarginRps)} req/s of demand is above modeled capacity.`)
    if (!impacts.length) impacts.push('The modeled service stays within the chosen capacity and latency assumptions.')
    root.querySelector('#scenario-impact')!.textContent = impacts.join(' ')

    const score = root.querySelector<HTMLElement>('#mission-score')!
    const objective = root.querySelector<HTMLElement>('#mission-objective')!
    score.textContent = `${clearedMissions.size} / ${incidentMissions.length} CLEARED`
    if (selectedMission) {
      const cleared = selectedMission.isComplete(result, input)
      if (cleared) clearedMissions.add(selectedMission.id)
      objective.textContent = cleared
        ? `MISSION CLEAR — ${selectedMission.title}. ${selectedMission.objective}`
        : `OBJECTIVE — ${selectedMission.objective}`
      objective.dataset.complete = String(cleared)
    } else {
      objective.textContent = 'Select a mission to start a guided incident.'
      objective.dataset.complete = 'false'
    }
  }

  root.querySelector<HTMLDivElement>('#scenario-missions')!.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>('[data-mission]')
    if (!button) return
    selectedMission = incidentMissions.find(mission => mission.id === button.dataset.mission)
    if (!selectedMission) return
    root.querySelectorAll<HTMLButtonElement>('[data-mission]').forEach(item => {
      item.setAttribute('aria-pressed', String(item === button))
    })
    const preset = selectedMission.preset
    root.querySelector<HTMLInputElement>('#scenario-replicas')!.value = String(preset.replicas)
    root.querySelector<HTMLInputElement>('#scenario-demand')!.value = String(preset.demand)
    root.querySelector<HTMLInputElement>('#scenario-skew')!.value = String(preset.skew)
    root.querySelector<HTMLInputElement>('#scenario-latency')!.value = String(preset.latency)
    root.querySelector<HTMLInputElement>('#scenario-node-failure')!.checked = preset.nodeFailure
    root.querySelector<HTMLInputElement>('#scenario-tool-failure')!.checked = preset.toolFailure
    update()
  })

  root.addEventListener('input', event => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'range') update()
  })
  root.addEventListener('change', event => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'checkbox') update()
  })
  update()
}

export function mountEngineeringLab(root: HTMLElement, projects: LabProject[], skills: LabSkill[]) {
  const visibleProjects = projects.filter(project => !isProfileRepository(project))
  root.innerHTML = `
    <div class="engineering-lab-grid">
      <section class="lab-panel relationship-panel" aria-labelledby="universe-title">
        <div class="lab-panel-heading">
          <div><span class="lab-kicker">01 / PROJECT RELATIONSHIP UNIVERSE</span><h3 id="universe-title">One skill. Many systems.</h3></div>
          <span class="lab-data-count">${visibleProjects.length} projects · ${skills.length} skills</span>
        </div>
        <p class="lab-intro">Select a technology to trace its connections through the project catalog and neighboring tools.</p>
        <div class="universe-technologies" id="universe-technologies" aria-label="Filter the project graph by technology"></div>
        <div class="universe-map" id="universe-map"></div>
        <div class="universe-results" id="universe-results" aria-live="polite"></div>
        <p class="lab-source-note">Connections come from repository languages, topics, descriptions, and README text—not inferred production claims.</p>
      </section>

      <section class="lab-panel simulator-panel" aria-labelledby="simulator-title">
        <div class="lab-panel-heading">
          <div><span class="lab-kicker">02 / WHAT IF? ENGINEERING SIMULATOR</span><h3 id="simulator-title">Break the happy path.</h3></div>
          <span class="scenario-badge">LOCAL MODEL</span>
        </div>
        <p class="lab-intro">Change the conditions and inspect how capacity, latency, and dependency failures interact.</p>
        <div class="scenario-missions" id="scenario-missions">
          <div class="scenario-mission-heading"><span>INCIDENT MISSIONS</span><strong id="mission-score">0 / 3 CLEARED</strong></div>
          <div class="scenario-mission-buttons" role="group" aria-label="Choose an incident response mission">
            ${incidentMissions.map(mission => `<button type="button" data-mission="${mission.id}" aria-pressed="false">${mission.title}</button>`).join('')}
          </div>
          <p class="scenario-mission-objective" id="mission-objective" aria-live="polite">Select a mission to start a guided incident.</p>
        </div>
        <div class="scenario-controls">
          <label class="scenario-control" for="scenario-replicas">
            <span>Application replicas <output id="scenario-replicas-value">3</output></span>
            <input id="scenario-replicas" type="range" min="1" max="12" value="3">
          </label>
          <label class="scenario-control" for="scenario-demand">
            <span>Incoming demand <output id="scenario-demand-value">180 req/s</output></span>
            <input id="scenario-demand" type="range" min="50" max="1000" step="10" value="180">
          </label>
          <label class="scenario-control" for="scenario-skew">
            <span>Traffic skew <output id="scenario-skew-value">0%</output></span>
            <input id="scenario-skew" type="range" min="0" max="80" step="5" value="0">
          </label>
          <label class="scenario-control" for="scenario-latency">
            <span>Added network latency <output id="scenario-latency-value">20 ms</output></span>
            <input id="scenario-latency" type="range" min="0" max="400" step="10" value="20">
          </label>
          <label class="scenario-switch"><input id="scenario-node-failure" type="checkbox"><span>Simulate one of three nodes failing</span></label>
          <label class="scenario-switch"><input id="scenario-tool-failure" type="checkbox"><span>Simulate an AI-agent tool failing</span></label>
        </div>
        <div class="scenario-status" id="scenario-status" data-outcome="healthy" aria-live="polite">
          <span>Scenario outcome</span><strong>Within model bounds</strong><p id="scenario-impact"></p>
        </div>
        <div class="scenario-metrics">
          <div><span>Surviving replicas</span><strong id="scenario-survivors"></strong></div>
          <div><span>Estimated capacity</span><strong id="scenario-capacity"></strong></div>
          <div><span>Capacity margin</span><strong id="scenario-margin"></strong></div>
          <div><span>Estimated p95 latency</span><strong id="scenario-p95"></strong></div>
        </div>
        <p class="scenario-assumptions">Illustrative model only—not a live cluster, load test, or measurement of Kowshik’s AI agent. Assumptions: 3 evenly balanced nodes, 100 req/s per replica, an 80 ms baseline, and a 120 ms recovery penalty for an unavailable agent tool.</p>
      </section>
    </div>`

  const universe = root.querySelector<HTMLElement>('.relationship-panel')
  const simulator = root.querySelector<HTMLElement>('.simulator-panel')
  if (universe) mountProjectUniverse(universe, visibleProjects, skills)
  if (simulator) mountScenarioSimulator(simulator)
}
