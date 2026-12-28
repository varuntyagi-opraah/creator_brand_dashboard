export const view = new URLSearchParams(location.search).get('view');
export const historical = view === 'historical' || /(?:^|[#&])(creator|brand|post)=/.test(location.hash);
export const researchView =
  view === 'research' || ['#research', '#directory', '#opportunities', '#shortlist'].includes(location.hash);
export const demo = view === 'demo';
