import { Widget } from './entry.js'

const instance: Widget.Widget = new Widget.Widget()
const a: number = instance.a
const marker: symbol = Widget.Widget.marker
const flag: boolean = Widget.Widget.Nested.flag

export { a, flag, marker }
