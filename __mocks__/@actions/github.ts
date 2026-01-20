export const getOctokit = jest.fn();

export const context = {
  payload: {},
  eventName: 'push',
  sha: 'test-sha',
  ref: 'refs/heads/main',
  workflow: 'test-workflow',
  action: 'test-action',
  actor: 'test-actor',
  job: 'test-job',
  runNumber: 1,
  runId: 12345,
  apiUrl: 'https://api.github.com',
  serverUrl: 'https://github.com',
  graphqlUrl: 'https://api.github.com/graphql',
  repo: {
    owner: 'test-owner',
    repo: 'test-repo'
  },
  issue: {
    owner: 'test-owner',
    repo: 'test-repo',
    number: 1
  }
};
