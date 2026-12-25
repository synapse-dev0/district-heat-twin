// A deterministic, fictional cooling cycle. The two curves are generated
// independently of the building-level dispatch experiment.
import {en,t} from './i18n.js'
export const historyCircuit = t('虚拟回路 A', 'Virtual Loop A')
export const sampleCount = 91
export const sampleDay = 45
export function makeSeries(length = sampleCount) {
  const date = [], pred = [], reference = []
  for (let i = 0; i < length; i++) {
    const season = 37 + 8 * Math.sin(Math.PI * i / (length - 1))
    const front = 2.9 * Math.sin(i * 0.41) + 1.4 * Math.cos(i * 0.83)
    const weatherError = 0.9 * Math.cos(i * 0.57) - 0.61 * Math.sin(i * 1.31)
    date.push(en ? 'Day ' + (i + 1) : '第 ' + (i + 1) + ' 天')
    pred.push(season + front)
    reference.push(season + front + weatherError)
  }
  return {date, pred, reference}
}
export const series = makeSeries()
export const mae = series.pred.reduce((sum,v,i)=>sum + Math.abs(v-series.reference[i]),0)/sampleCount
