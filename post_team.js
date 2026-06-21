(async ()=>{
  try{
    const data={
      tournamentId: 'TN1780592122040',
      teamName: 'Team Node',
      sportId: 'SP005',
      sportName: 'Cricket',
      players: ['P1','P2','P3'],
      extras: [],
      organizerId: 'ORG001'
    };

    const res = await fetch('http://localhost:5000/api/teams/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const text = await res.text();
    console.log('STATUS', res.status);
    console.log(text);
  }catch(e){
    console.error('ERR', e);
  }
})();
