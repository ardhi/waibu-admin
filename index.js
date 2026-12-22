/**
 * Plugin factory
 *
 * @param {string} pkgName - NPM package name
 * @returns {class}
 */
async function factory (pkgName) {
  const me = this

  /**
   * WaibuAdmin class
   *
   * @class
   */
  class WaibuAdmin extends this.app.baseClass.Base {
    constructor () {
      super(pkgName, me.app)
      this.config = {
        waibu: {
          title: 'Admin',
          prefix: 'admin'
        },
        waibuMpa: {
          redirect: {
            '/': 'waibuAdmin:/dashboard'
          }
        }
      }
    }

    buildAccordionMenu = (menu, locals, req) => {
      const { routePath } = this.app.waibu
      const dropdown = ['<div><c:accordion no-border text="nowrap" border="side:top">']
      const items = []
      items.push('<c:list type="group" no-border hover>')
      let hasActive = false
      for (const child of menu.children) {
        if (child.title === '-') continue
        const href = routePath(child.href, { params: child.params })
        let active = locals._meta.url === href
        if (!active) active = child.href.includes('/:action') && locals._meta.url.startsWith(href.split('/').slice(0, -1).join('/') + '/')
        child.href = href
        if (active) hasActive = true
        items.push(`<c:list-item href="${child.href}" t:content="${child.title}" ${active ? 'active' : ''} />`)
      }
      items.push('</c:list></c:accordion-item>')
      items.unshift(`<c:accordion-item header="${req.t(menu.title)}&nbsp;&nbsp;" body-no-padding narrow-header ${hasActive ? 'show-on-start' : ''}>`)
      dropdown.push(...items)
      dropdown.push('</c:accordion></div>')
      return dropdown.join('\n')
    }

    handleNotFound = async (req) => {
      const { getPluginByPrefix } = this.app.waibu
      const { find, isString, get } = this.app.lib._
      const [, appPrefix, prefix] = req.url.split('/')
      const plugin = getPluginByPrefix(prefix)
      const appPlugin = getPluginByPrefix(appPrefix)
      let url
      if (plugin) {
        const route = find(this.app.waibu.routes, r => {
          const methods = isString(r.method) ? [r.method] : r.method
          return get(r, 'config.subRoute') === plugin.ns && methods.includes('GET') &&
            get(r, 'config.webApp') === 'waibuMpa' &&
            get(r, 'config.ns') === appPlugin.name
        })
        if (route) url = route.url.replace('/:action', '/list').replace('/:model/', '/cdb-country/')
      }
      return url
    }
  }

  return WaibuAdmin
}

export default factory
