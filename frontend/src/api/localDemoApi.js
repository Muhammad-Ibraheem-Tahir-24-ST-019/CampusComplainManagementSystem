import { invalidInput } from '../../../backend/src/validation.mjs'
import { createTickets, readWorkspace, writeWorkspace } from '../demoData.js'

const result = data => ({ data })
const notFound = message => {
  const error = new Error(message)
  error.response = { status: 404, data: { message } }
  throw error
}

const MILESTONE_PERCENT = new Map(Object.entries({
  'Domain Walkthrough': 10,
  'Design': 25,
  'Design Inspection': 40,
  'Code': 65,
  'Code Inspection': 85,
  'Promote to Build': 100,
  'Completed': 100,
}))

export function localRequest(method, path, body = {}) {
  const [basePath, queryString] = path.replace(/^\//, '').split('?')
  body=JSON.parse(JSON.stringify(body))
  const problem=invalidInput(method,basePath,body,queryString)
  if(problem){
    const error=new Error(problem)
    error.response={status:400,data:{message:problem}}
    throw error
  }
  const route = basePath.split('/').filter(Boolean)
  const queryParams = new URLSearchParams(queryString || '')
  const workspace = readWorkspace()
  const allTickets = workspace.meetings.flatMap(meeting => meeting.tickets || [])

  // Workspace summary
  if (route[0] === 'workspace' && method === 'GET') {
    const activeSprint = workspace.sprints.find(s => s.status === 'active') || workspace.sprints[0]
    return result({
      mode: 'local-fallback',
      members: workspace.members,
      meetings: workspace.meetings.map(m => ({ ...m, ticket_count: (m.tickets || []).length })),
      sprints: workspace.sprints,
      activeSprint,
      featureSets: workspace.featureSets,
      ticket_count: allTickets.length,
      pushed_count: allTickets.filter(t => t.status === 'Pushed').length,
    })
  }

  // Team
  if (route[0] === 'team' && method === 'GET') return result({ members: workspace.members })

  // Meetings
  if (route[0] === 'meetings' && route.length === 1 && method === 'GET') {
    return result({ meetings: workspace.meetings.map(m => ({ ...m, ticket_count: (m.tickets || []).length })) })
  }

  if (route[0] === 'meetings' && route.length === 1 && method === 'POST') {
    if (!body.title?.trim() || !body.transcript?.trim()) {
      const error = new Error('Meeting title and transcript are required.')
      error.response = { status: 400, data: { message: error.message } }
      throw error
    }
    const meetingId = `m-${Date.now()}`
    const meeting = {
      id: meetingId,
      title: body.title.trim(),
      transcript: body.transcript.trim(),
      ceremony_type: body.ceremony_type || 'Daily Scrum',
      methodology: body.methodology || 'Scrum',
      sprint_id: body.sprint_id || 's-1',
      feature_set_id: body.feature_set_id || 'fs-1',
      date: new Date().toISOString(),
      status: 'Ready to review',
    }
    const tickets = createTickets(meeting.transcript, workspace.members, {
      sprint_id: meeting.sprint_id,
      feature_set_id: meeting.feature_set_id,
    }).map(ticket => ({ ...ticket, meeting_id: meeting.id }))
    workspace.meetings.unshift({ ...meeting, tickets })
    writeWorkspace(workspace)
    return result({ meeting, tickets })
  }

  if (route[0] === 'meetings' && route.length === 2 && method === 'GET') {
    const meeting = workspace.meetings.find(m => m.id === route[1])
    if (!meeting) return notFound('Meeting not found')
    return result({
      meeting,
      tickets: (meeting.tickets || []).map(t => ({
        ...t,
        assignee_name: workspace.members.find(m => m.id === t.assignee)?.name || null,
      })),
    })
  }

  if (route[0] === 'meetings' && route.length === 3 && route[2] === 'tickets' && method === 'POST') {
    const meeting = workspace.meetings.find(m => m.id === route[1])
    if (!meeting) return notFound('Meeting not found')
    const ticket = {
      id: `t-local-${Date.now()}-${Math.random()}`,
      meeting_id: meeting.id,
      sprint_id: Object.hasOwn(body, 'sprint_id') ? body.sprint_id : meeting.sprint_id || 's-1',
      feature_set_id: body.feature_set_id || 'fs-1',
      type: body.type || 'Task',
      summary: body.summary || '',
      description: body.description || '',
      priority: body.priority || 'Medium',
      points: Number(body.points) || 3,
      assignee: body.assignee || '',
      status: 'Draft',
      workflow_status: body.workflow_status || 'To Do',
      jiraKey: null,
      class_name: body.class_name || 'GeneralService',
      fdd_milestone: body.fdd_milestone || 'Design',
      xp_type: body.xp_type || 'User Story',
      pair_driver_id: body.pair_driver_id || body.assignee || '',
      pair_navigator_id: body.pair_navigator_id || '',
      acceptance_tests: body.acceptance_tests || [],
    }
    meeting.tickets = meeting.tickets || []
    meeting.tickets.push(ticket)
    writeWorkspace(workspace)
    return result({ ticket })
  }

  // Tickets
  if (route[0] === 'tickets' && route.length === 2 && method === 'PUT') {
    for (const meeting of workspace.meetings) {
      const ticket = (meeting.tickets || []).find(t => t.id === route[1])
      if (ticket) {
        Object.assign(ticket, body)
        writeWorkspace(workspace)
        return result({ ticket })
      }
    }
    return notFound('Ticket not found')
  }

  if (route[0] === 'tickets' && route.length === 2 && method === 'DELETE') {
    for (const meeting of workspace.meetings) {
      meeting.tickets = (meeting.tickets || []).filter(t => t.id !== route[1])
    }
    writeWorkspace(workspace)
    return result({ message: 'Ticket deleted' })
  }

  // Jira push
  if (route[0] === 'jira' && route[1] === 'push' && method === 'POST') {
    const meeting = workspace.meetings.find(m => m.id === (body.meeting_id || body.meetingId))
    if (!meeting) return notFound('Meeting not found')
    const drafts = (meeting.tickets || []).filter(t => t.status !== 'Pushed')
    if (body.approved_ids && (drafts.length !== body.approved_ids.length ||
        !drafts.every(t => body.approved_ids.includes(t.id)))) {
      throw new Error('Drafts changed. Check the saved meeting before sending.')
    }
    let sequence = Number(localStorage.getItem('meetingtojira.sequence') || 112)
    const pushed_tickets = (meeting.tickets || []).filter(t => t.status !== 'Pushed').map(t => ({
      ...t,
      status: 'Pushed',
      workflow_status: t.workflow_status || 'To Do',
      jiraKey: `MTJ-${sequence++}`,
    }))
    localStorage.setItem('meetingtojira.sequence', String(sequence))
    const byId = new Map(pushed_tickets.map(t => [t.id, t]))
    meeting.tickets = (meeting.tickets || []).map(t => byId.get(t.id) || t)
    meeting.status = 'Pushed to Jira'
    writeWorkspace(workspace)
    return result({ mode: 'local-fallback', pushed_tickets })
  }

  // Sprints
  if (route[0] === 'sprints' && route.length === 1 && method === 'GET') {
    const sprintsWithStats = workspace.sprints.map(sprint => {
      const sprintTickets = allTickets.filter(t => t.sprint_id === sprint.id)
      const totalPoints = sprintTickets.reduce((acc, t) => acc + (Number(t.points) || 0), 0)
      const completedPoints = sprintTickets
        .filter(t => t.workflow_status === 'Done')
        .reduce((acc, t) => acc + (Number(t.points) || 0), 0)
      return {
        ...sprint,
        ticket_count: sprintTickets.length,
        total_points: totalPoints,
        completed_points: completedPoints,
        progress: totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0,
      }
    })
    return result({ sprints: sprintsWithStats })
  }

  if (route[0] === 'sprints' && route.length === 1 && method === 'POST') {
    const sprint = {
      id: `s-${Date.now()}`,
      name: body.name?.trim() || 'New Sprint',
      goal: body.goal?.trim() || '',
      status: 'planned',
      startDate: body.startDate || new Date().toISOString(),
      endDate: body.endDate || new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString(),
      capacity: Number(body.capacity) || 20,
    }
    workspace.sprints.push(sprint)
    writeWorkspace(workspace)
    return result({ sprint })
  }

  if (route[0] === 'sprints' && route[2] === 'start' && method === 'POST') {
    const sprint = workspace.sprints.find(s => s.id === route[1])
    if (!sprint) return notFound('Sprint not found')
    sprint.status = 'active'
    writeWorkspace(workspace)
    return result({ message: `Sprint "${sprint.name}" is now active.` })
  }

  if (route[0] === 'sprints' && route[2] === 'complete' && method === 'POST') {
    const sprint = workspace.sprints.find(s => s.id === route[1])
    if (!sprint) return notFound('Sprint not found')
    sprint.status = 'completed'
    writeWorkspace(workspace)
    return result({ message: `Sprint "${sprint.name}" completed.` })
  }

  // Scrum Board
  if (route[0] === 'scrum' && route[1] === 'board' && method === 'GET') {
    const sprintId = queryParams.get('sprint_id') || workspace.sprints.find(s => s.status === 'active')?.id || workspace.sprints[0]?.id
    const sprint = workspace.sprints.find(s => s.id === sprintId)
    const sprintTickets = sprint
      ? allTickets.filter(t => t.sprint_id === sprint.id)
      : allTickets

    const decoratedTickets = sprintTickets.map(t => ({
      ...t,
      assignee_name: workspace.members.find(m => m.id === t.assignee)?.name || 'Unassigned',
      assignee_avatar: workspace.members.find(m => m.id === t.assignee)?.initials || '?',
      assignee_color: workspace.members.find(m => m.id === t.assignee)?.color || '#6c7280',
      pair_driver: workspace.members.find(m => m.id === t.pair_driver_id) || null,
      pair_navigator: workspace.members.find(m => m.id === t.pair_navigator_id) || null,
    }))

    const columns = {
      'To Do': decoratedTickets.filter(t => (t.workflow_status || 'To Do') === 'To Do'),
      'In Progress': decoratedTickets.filter(t => t.workflow_status === 'In Progress'),
      'In Review': decoratedTickets.filter(t => t.workflow_status === 'In Review'),
      'Done': decoratedTickets.filter(t => t.workflow_status === 'Done'),
    }

    const totalPoints = decoratedTickets.reduce((a, t) => a + (Number(t.points) || 0), 0)
    const completedPoints = columns['Done'].reduce((a, t) => a + (Number(t.points) || 0), 0)

    return result({
      sprint,
      sprints: workspace.sprints,
      members: workspace.members,
      columns,
      metrics: {
        totalPoints,
        completedPoints,
        progressPercent: totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0,
        totalTickets: decoratedTickets.length,
      },
    })
  }

  // Scrum Backlog
  if (route[0] === 'scrum' && route[1] === 'backlog' && method === 'GET') {
    const backlogTickets = allTickets.filter(t => !t.sprint_id).map(t => ({
      ...t,
      assignee_name: workspace.members.find(m => m.id === t.assignee)?.name || 'Unassigned',
      assignee_color: workspace.members.find(m => m.id === t.assignee)?.color || '#6c7280',
    }))

    const sprintGroups = workspace.sprints.map(sprint => {
      const items = allTickets.filter(t => t.sprint_id === sprint.id).map(t => ({
        ...t,
        assignee_name: workspace.members.find(m => m.id === t.assignee)?.name || 'Unassigned',
        assignee_color: workspace.members.find(m => m.id === t.assignee)?.color || '#6c7280',
      }))
      const totalPoints = items.reduce((acc, t) => acc + (Number(t.points) || 0), 0)
      return {
        ...sprint,
        tickets: items,
        total_points: totalPoints,
      }
    })

    return result({ backlog: backlogTickets, sprints: sprintGroups, members: workspace.members })
  }

  // FDD Parking Lot
  if (route[0] === 'fdd' && route[1] === 'parking-lot' && method === 'GET') {
    const parkingLot = workspace.featureSets.map(fs => {
      const fsTickets = allTickets.filter(t => t.feature_set_id === fs.id)
      const ownerMember = workspace.members.find(m => m.id === fs.owner)

      let progressSum = 0
      fsTickets.forEach(t => {
        const milestone = t.fdd_milestone || 'Design'
        progressSum += MILESTONE_PERCENT.get(milestone) ?? 25
      })

      const averageProgress = fsTickets.length > 0 ? Math.round(progressSum / fsTickets.length) : 0
      const completedCount = fsTickets.filter(t => t.fdd_milestone === 'Promote to Build' || t.fdd_milestone === 'Completed').length

      return {
        ...fs,
        owner_name: ownerMember?.name || 'Unassigned',
        owner_initials: ownerMember?.initials || '?',
        owner_color: ownerMember?.color || '#6859e8',
        total_features: fsTickets.length,
        completed_features: completedCount,
        progress_percent: averageProgress,
        features: fsTickets.map(t => ({
          ...t,
          assignee_name: workspace.members.find(m => m.id === t.assignee)?.name || 'Unassigned',
        })),
      }
    })

    return result({ featureSets: parkingLot, members: workspace.members })
  }

  if (route[0] === 'fdd' && route[1] === 'milestone' && route.length === 3 && method === 'PUT') {
    const ticketId = route[2]
    for (const meeting of workspace.meetings) {
      const t = (meeting.tickets || []).find(x => x.id === ticketId)
      if (t) {
        t.fdd_milestone = body.milestone
        if (body.milestone === 'Promote to Build' || body.milestone === 'Completed') t.workflow_status = 'Done'
        writeWorkspace(workspace)
        return result({ ticket: t })
      }
    }
    return notFound('Ticket not found')
  }

  // XP Iteration
  if (route[0] === 'xp' && route[1] === 'iteration' && method === 'GET') {
    const activeSprint = workspace.sprints.find(s => s.status === 'active')
    const iterationTickets = allTickets.filter(t => !activeSprint || t.sprint_id === activeSprint.id || t.status === 'Pushed')

    const pairMatrix = []
    workspace.members.forEach(driver => {
      workspace.members.forEach(navigator => {
        if (driver.id !== navigator.id) {
          const pairedTickets = iterationTickets.filter(
            t => t.pair_driver_id === driver.id && t.pair_navigator_id === navigator.id
          )
          if (pairedTickets.length > 0) {
            pairMatrix.push({
              driver,
              navigator,
              tickets: pairedTickets,
              count: pairedTickets.length,
            })
          }
        }
      })
    })

    let totalTests = 0
    let passedTests = 0
    iterationTickets.forEach(t => {
      (t.acceptance_tests || []).forEach(test => {
        totalTests++
        if (test.passed) passedTests++
      })
    })

    const spikes = iterationTickets.filter(t => t.xp_type === 'Spike' || t.type === 'Spike')
    const refactorings = iterationTickets.filter(t => t.xp_type === 'Refactoring')

    return result({
      iteration: activeSprint || { name: 'Current Iteration', goal: 'Test-driven release cycle' },
      tickets: iterationTickets.map(t => ({
        ...t,
        driver_name: workspace.members.find(m => m.id === t.pair_driver_id)?.name || 'Unassigned',
        navigator_name: workspace.members.find(m => m.id === t.pair_navigator_id)?.name || 'Solo',
      })),
      pairMatrix,
      spikes,
      refactorings,
      tddStats: {
        totalTests,
        passedTests,
        passRate: totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0,
      },
      members: workspace.members,
    })
  }

  if (route[0] === 'xp' && route[1] === 'pair' && route.length === 3 && method === 'PUT') {
    const ticketId = route[2]
    for (const meeting of workspace.meetings) {
      const t = (meeting.tickets || []).find(x => x.id === ticketId)
      if (t) {
        t.pair_driver_id = body.driver_id
        t.pair_navigator_id = body.navigator_id
        t.assignee = body.driver_id
        writeWorkspace(workspace)
        return result({ ticket: t })
      }
    }
    return notFound('Ticket not found')
  }

  if (route[0] === 'xp' && route[1] === 'test' && route.length === 4 && method === 'PUT') {
    const ticketId = route[2]
    const testId = route[3]
    for (const meeting of workspace.meetings) {
      const t = (meeting.tickets || []).find(x => x.id === ticketId)
      if (t) {
        t.acceptance_tests = (t.acceptance_tests || []).map(test =>
          test.id === testId ? { ...test, passed: !test.passed } : test
        )
        writeWorkspace(workspace)
        return result({ ticket: t })
      }
    }
    return notFound('Ticket not found')
  }

  return notFound(`No local demo handler for ${method} /${route.join('/')}`)
}
