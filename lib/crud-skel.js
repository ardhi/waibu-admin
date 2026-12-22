async function crudSkel (model, req, reply, { tpl, layoutTpl, title, options } = {}) {
  const { importModule } = this.app.bajo
  const skel = await importModule('waibuDb:/lib/crud/skel.js')
  const { action } = req.params
  tpl = tpl ?? `waibuAdmin.template:/crud/${action}.html`
  layoutTpl = layoutTpl ?? `waibuAdmin.layout:/crud/${action === 'list' ? 'default' : 'narrow'}.html`
  const params = { page: { layout: layoutTpl, title } }
  return await skel.call(this.app.waibuDb, model, req, reply, { params, tpl, layoutTpl, title, options })
}

export default crudSkel
