// What the iPhone app sells. Apple holds the real prices. Each id is a product in App Store Connect: the bundle id, a dot, then this id.
// Never sell tries at the claw or anything random: Apple is told that there is no betting and there are no prizes.
window.SHOP = {
  help: { one: 'rescue', many: 'rescues', start: 3 },   // start: how many a new player has
  plus: 'free with Plus',
  items: [
    { id: 'plus', once: true, name: 'Clawgic Plus', note: 'One time. No banner or full-screen ads, and a free rescue every game.' },
    { id: 'five', give: 5, name: '5 rescues', note: 'Machine full? Clear the top half of the pile and play on. Once per game.' },
    { id: 'twenty', give: 20, name: '20 rescues', note: 'The same, for longer.' }
  ]
};
