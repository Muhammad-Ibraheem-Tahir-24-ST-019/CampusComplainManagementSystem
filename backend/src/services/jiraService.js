/**
 * Mock Jira Service
 * In production, replace these with real Atlassian REST API calls.
 */

let issueCounter = 1000;

/**
 * pushTicketsToJira — mock-push an array of tickets and return fake issue keys.
 * @param {Array} tickets
 * @param {{ jira_domain: string, jira_email: string, jira_token: string }} jiraConfig
 * @returns {Promise<{ success: boolean, results: Array }>}
 */
async function pushTicketsToJira(tickets, jiraConfig) {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 300));

  if (!tickets || tickets.length === 0) {
    return { success: false, error: 'No tickets provided' };
  }

  const results = tickets.map(ticket => {
    issueCounter++;
    const key = `PROJ-${issueCounter}`;
    const id  = String(10000 + issueCounter);
    return {
      ticket_id: ticket.id,
      jira_issue_key: key,
      jira_issue_id: id,
      jira_url: `https://${jiraConfig?.jira_domain || 'demo.atlassian.net'}/browse/${key}`,
      status: 'created',
    };
  });

  return {
    success: true,
    results,
    message: `Successfully created ${results.length} issue(s) in Jira`,
  };
}

/**
 * testConnection — mock test of Jira credentials.
 * @param {{ jira_domain: string, jira_email: string, jira_token: string }} jiraConfig
 * @returns {Promise<{ success: boolean, message: string }>}
 */
async function testConnection(jiraConfig) {
  await new Promise(resolve => setTimeout(resolve, 200));

  if (!jiraConfig || !jiraConfig.jira_domain) {
    return {
      success: false,
      connected: false,
      message: 'No Jira domain configured. Running in demo mode.',
      mode: 'demo',
    };
  }

  // Mock: any domain with @ in email is "valid"
  const emailValid = jiraConfig.jira_email && jiraConfig.jira_email.includes('@');
  const tokenValid = jiraConfig.jira_token && jiraConfig.jira_token.length > 5;

  if (emailValid && tokenValid) {
    return {
      success: true,
      connected: true,
      message: `Connected to ${jiraConfig.jira_domain} as ${jiraConfig.jira_email}`,
      mode: 'live',
      jira_url: `https://${jiraConfig.jira_domain}`,
    };
  }

  return {
    success: false,
    connected: false,
    message: 'Invalid Jira credentials. Please check your domain, email, and API token.',
    mode: 'error',
  };
}

module.exports = { pushTicketsToJira, testConnection };
