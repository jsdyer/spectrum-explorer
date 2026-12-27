const number = new Intl.NumberFormat('en-CA')
function money(n) {
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + ' billion'
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + ' million'
  return '$' + number.format(n)
}

export function verdict(a, b, metric) {
  const diff = Math.abs(a[metric] - b[metric])
  const winner = a[metric] > b[metric] ? a.name : b.name
  if (metric === 'price') {
    if (!diff) return a.price ? 'Both paid the same price' : 'Neither paid for new blocks'
    return winner + ' paid ' + money(diff) + ' more'
  }
  if (!diff) return a.won ? 'Both won the same number of new blocks' : 'Neither won new blocks'
  return winner + ' won ' + diff + ' more new block' + (diff === 1 ? '' : 's')
}

function comparison(root) {
  const inputs = [...root.querySelectorAll('select')]
  const buttons = root.querySelectorAll('[data-by]')
  const bars = root.querySelectorAll('.bid-row')
  let metric = 'price'
  function render() {
    const bidders = inputs.map((select, i) => {
      for (const option of select.options) option.disabled = option.value === inputs[1-i].value
      const choice = select.selectedOptions[0]
      return { name: choice.textContent, price: +choice.dataset.price, won: +choice.dataset.won }
    })
    root.querySelector('#bid-answer').textContent = verdict(...bidders, metric)
    root.querySelector('#bid-contrast').textContent = verdict(...bidders, metric === 'won' ? 'price' : 'won') + '.'
    const max = Math.max(1, ...bidders.map(item => item[metric]))
    bidders.forEach((item, i) => {
      const bar = bars[i]
      bar.querySelector('b').textContent = item.name
      bar.querySelector('strong').textContent = metric === 'price' ? '$' + number.format(item.price) :
        number.format(item.won) + (item.won === 1 ? ' block' : ' blocks')
      bar.querySelector('i').style.width = (item[metric] / max * 100) + '%'
    })
    for (const button of buttons) {
      const active = button.dataset.by === metric
      button.setAttribute('aria-pressed', String(active))
      button.toggleAttribute('data-coolcode-action', !active)
    }
  }
  for (const button of buttons) button.addEventListener('click', () => {
    if (button.dataset.by === metric) return
    metric = button.dataset.by
    render()
  })
  for (const select of inputs) select.addEventListener('change', render)
  render()
  root.querySelector('.bid-tabs').hidden = false
  root.querySelector('.bid-choices').hidden = false
}

if (typeof document !== 'undefined') comparison(document.getElementById('bid-compare'))
