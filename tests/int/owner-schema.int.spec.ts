import { describe, expect, it } from 'vitest'

import { aboutSchema, contactSchema, homeSchema, shelfSchema } from '@/utilities/ownerSchema'

const types = (schema: { '@graph': unknown[] }) =>
  schema['@graph'].map((node) => (node as { '@type': string })['@type'])

const shelf = {
  crumbs: [{ href: '/', label: 'Home' }],
  description: 'd',
  items: [{ href: '/products/ghee', name: 'Ghee' }],
  listId: 'products',
  listName: 'l',
  name: 'n',
  path: '/products/fresh-from-produce',
  total: 41,
}

describe("the owner's page schema", () => {
  it('carries only the nodes each head listed', () => {
    expect(types(homeSchema('n', 'd', []))).toEqual(['WebSite', 'WebPage', 'FoodEstablishment', 'FAQPage'])
    expect(types(aboutSchema('n', 'd'))).toEqual(['WebSite', 'AboutPage', 'BreadcrumbList', 'FoodEstablishment'])
    expect(types(contactSchema('n', 'd'))).toEqual(['WebSite', 'ContactPage', 'FoodEstablishment'])
    expect(
      types(
        shelfSchema({
          ...shelf,
          range: { category: 'c', description: 'd', id: 'farm-fresh', name: 'n', prices: [[55], [200, 750], []] },
        }),
      ),
    ).toEqual(['WebSite', 'CollectionPage', 'BreadcrumbList', 'ItemList', 'Product', 'FoodEstablishment'])
  })

  it('prices the range from the products and claims no rating', () => {
    const schema = shelfSchema({
      ...shelf,
      range: { category: 'c', description: 'd', id: 'farm-fresh', name: 'n', prices: [[55], [200, 750], []] },
    })

    expect(JSON.stringify(schema)).toContain('"lowPrice":"55","highPrice":"750","offerCount":"2"')
    expect(JSON.stringify(schema)).not.toContain('aggregateRating')
  })

  it('has no price node for a subscription range', () => {
    expect(types(shelfSchema(shelf))).not.toContain('Product')
  })
})
