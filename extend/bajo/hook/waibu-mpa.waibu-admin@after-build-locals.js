async function afterBuildLocals (locals, req, opts) {
  const { callHandler, runHook } = this.app.bajo
  const { getPluginPrefix } = this.app.waibu
  const { routePath, findRoute } = this.app.waibu
  const { getPluginTitle } = this.app.waibuMpa
  const { get, isString, last, camelCase, cloneDeep, isFunction } = this.app.lib._
  const items = []
  const urlPath = req.url.split('?')[0].split('#')[0]
  items.push({ icon: 'speedometer', href: routePath('waibuAdmin:/dashboard'), title: req.t('Dashboard') })
  // scan subroutes
  const route = {}
  for (const r of this.app.waibu.routes) {
    const methods = isString(r.method) ? [r.method] : r.method
    if (!(methods.includes('GET') && get(r, 'config.webApp') === 'waibuMpa' && get(r, 'config.ns') === this.ns)) continue
    let url = r.url
    const parts = url.split('/')
    if (last(parts) === ':action') {
      parts.pop()
      parts.push('list')
      url = parts.join('/')
    }
    if (!r.config.subRoute) continue
    const [,, prefix, item] = url.split('/')
    const title = req.t(get(r, 'config.title', req.t(camelCase(item))))
    const menuHandler = get(this, `app.${r.config.subRoute}.config.waibuAdmin.menuHandler`)
    if (menuHandler === false) continue
    if (!route[r.config.subRoute]) {
      if (menuHandler) {
        const cprefix = getPluginPrefix(r.config.subRoute, 'waibuMpa', false)
        let menu
        if (isString(menuHandler)) menu = await callHandler(menuHandler, locals, req)
        else if (isFunction(menuHandler)) menu = await menuHandler.call(this.app[r.config.subRoute], locals, req)
        else menu = cloneDeep(menuHandler)
        await runHook(`${r.config.subRoute}:afterAdminMenu`, menu, locals, req)
        const all = []
        for (const idx in menu) {
          const m = menu[idx]
          if (m.children) {
            m.children = m.children.filter(c => {
              const route = findRoute(c.href)
              if (!route) return false
              c.href = c.href.replace('{prefix}', cprefix) // TODO: need observation
              if (get(route, 'config.xSite')) return get(req, 'user.isXSiteAdmin')
              return get(req, 'user.isAdmin')
            })
            if (m.children.length === 0) continue
            const item = this.buildAccordionMenu(m, locals, req)
            // if (all.length > 0) all.push('<c:dropdown-item divider />')
            all.push(item)
          } else {
            const route = findRoute(m.href)
            if (!route) continue
            if (get(route, 'config.xSite') && !get(req, 'user.isXSiteAdmin')) continue
            if (!get(req, 'user.isAdmin')) continue
            if (idx === '0') all.push('<c:dropdown-item divider />')
            if (m.title === '-') all.push('<c:dropdown-item divider margin="all:0" padding="all:0" />')
            else {
              const href = routePath(m.href, { params: m.params })
              let active = urlPath === href
              if (!active) active = m.href.includes('/:action') && urlPath.startsWith(href.split('/').slice(0, -1).join('/') + '/')
              all.push(`<c:dropdown-item href="${href}" t:content="${m.title}" ${active ? 'active' : ''}/>`)
            }
          }
        }
        if (all.length > 0) {
          route[r.config.subRoute] = {
            icon: get(this, `app.${r.config.subRoute}.config.waibuMpa.icon`, 'grid'),
            dropdown: true,
            ns: r.config.subRoute,
            ohref: routePath(`${this.ns}:/${prefix}`),
            html: [
              `<c:dropdown-item header t:content="${getPluginTitle(r.config.subRoute, req)}" />`
              // '<c:dropdown-item divider />'
            ]
          }
          route[r.config.subRoute]['dropdown-auto-close'] = 'outside'
          route[r.config.subRoute].html.push(...all)
        }
      }
    }
    if (!menuHandler && route[r.config.subRoute]) {
      const active = urlPath.startsWith(url.split('?')[0].split('#')[0])
      route[r.config.subRoute].html.push(`<c:dropdown-item href="${url}" t:content="${title}" ${active ? 'active' : ''}/>`)
    }
  }
  for (const r in route) {
    const item = route[r]
    if (item.ns) item.title = getPluginTitle(item.ns, req)
    item.html = item.html.join('\n')
    items.push(item)
  }
  // bottom
  items.push({ component: 'navDropdownSetting', bottom: true, 'icon-style': 'font-size: 1.5rem;' })
  locals.sidebar = items
}

export default afterBuildLocals
