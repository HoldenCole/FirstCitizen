# Writes the price page (docs/price/index.html) and the table in docs/PRICE.md from docs/price/prices.json.
# After a cycle: add that build's row to prices.json and run `python3 docs/price/make.py`.
import json, os, re
D = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(D + '/prices.json')); B = ['casual', 'rpg', 'history']
mean = lambda r, q: sum(r[b][q] for b in B) / 3
usd = lambda x: f'${x:.2f}'
# The trend: the first run's average, then the gains one on another, each gain given by one and the same set of buyers.
trend = []
for r in R: trend.append(mean(r, 'pay') if r['same_buyers_gave_it'] is None else trend[-1] + mean(r, 'pay') - r['same_buyers_gave_it'])
gain = lambda r: '' if r['same_buyers_gave_it'] is None else f"+{usd(mean(r, 'pay') - r['same_buyers_gave_it'])}".replace('+$-', '−$')
rows = [f"| {r['build']} | {usd(r['casual']['pay'])} | {usd(r['rpg']['pay'])} | {usd(r['history']['pay'])} | {usd(mean(r,'pay'))} | {gain(r)} | **{usd(trend[i])}** | {mean(r,'buy_at_10'):.0f}% | {mean(r,'buy_at_15'):.0f}% | {mean(r,'buy_at_20'):.0f}% | {mean(r,'refund'):.0f}% |" for i, r in enumerate(R)]
md = D + '/../PRICE.md'; t = open(md).read()
head = '| Version | Casual | RPG player | History reader | Average as given | Gain on the version before, same buyers | **Trend** | Buy at $9.99 | at $14.99 | at $19.99 | Refund |\n|---|---|---|---|---|---|---|---|---|---|---|\n'
t = re.sub(r'<!-- table -->.*?<!-- end -->', lambda m: '<!-- table -->\n' + head + '\n'.join(rows) + '\n<!-- end -->', t, flags=re.S); open(md, 'w').write(t)
slim = [{'n': r['build'], 'p': [r[b]['pay'] for b in B], 'g': r['same_buyers_gave_it'], 't': round(trend[i], 2), 'b': [round(mean(r, q)) for q in ('buy_at_10', 'buy_at_15', 'buy_at_20', 'refund')]} for i, r in enumerate(R)]
page = open(D + '/page.html').read(); a, z = mean(R[0], 'pay'), mean(R[-1], 'pay')
page = page.replace('/*DATA*/', json.dumps(slim)).replace('{{FIRST}}', usd(a)).replace('{{LAST}}', usd(z)).replace('{{TREND}}', usd(trend[-1])).replace('{{WAS}}', usd(R[-1]['same_buyers_gave_it'])).replace('{{BEFORE}}', R[-1]['before']).replace('{{LASTNAME}}', R[-1]['build']).replace('{{FIRSTNAME}}', R[0]['build'])
page = page.replace('{{CHANGE}}', gain(R[-1]))
page = page.replace('{{UP}}', gain(R[-1]).replace('+', '')).replace('{{B20}}', f"{mean(R[-1], 'buy_at_20'):.0f}%")
page = page.replace('{{B10}}', f"{mean(R[-1], 'buy_at_10'):.0f}%").replace('{{A10}}', f"{mean(R[0], 'buy_at_10'):.0f}%").replace('{{RF}}', f"{mean(R[-1], 'refund'):.0f}%").replace('{{RA}}', f"{mean(R[0], 'refund'):.0f}%")
open(D + '/index.html', 'w').write(page); print('\n'.join(rows))
