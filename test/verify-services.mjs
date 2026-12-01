import { chromium } from 'playwright';

async function verifyServices() {
  const browser = await chromium.launch();
  let failures = 0;

  const assert = (cond, msg) => {
    if (!cond) {
      console.error('FAIL:', msg);
      failures++;
    } else {
      console.log('PASS:', msg);
    }
  };

  const viewports = [
    { name: 'desktop-1440', width: 1440, height: 900, expectedCols: 3 },
    { name: 'tablet-landscape-1024', width: 1024, height: 768, expectedCols: 2 },
    { name: 'tablet-portrait-768', width: 768, height: 1024, expectedCols: 2 },
    { name: 'mobile-390', width: 390, height: 844, expectedCols: 1 },
  ];

  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto('http://localhost:4200/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // 1. Check NO localhost URLs in any anchor href
    const localhostLinks = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('a[href]'))
        .map((a) => a.getAttribute('href') || '')
        .filter((h) => h.includes('localhost'));
    });
    assert(localhostLinks.length === 0, `[${vp.name}] Zero localhost URLs in anchor hrefs`);

    // 2. Scroll to Services via Nav
    if (vp.width <= 900) {
      await page.click('.burger-btn');
      await page.waitForTimeout(200);
    }
    await page.locator('.nav-link', { hasText: 'Services' }).click();
    await page.waitForTimeout(1800);

    const check = await page.evaluate(() => {
      const section = document.getElementById('services');
      const contact = document.getElementById('contact');
      const projectOrbit = document.getElementById('project-orbit');
      const cards = Array.from(document.querySelectorAll('.service-card'));
      const grid = document.querySelector('.services-grid');
      const gridCols = grid ? window.getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0;
      const docOverflow = document.documentElement.scrollWidth > window.innerWidth;

      const textAll = section ? section.textContent || '' : '';
      const hasPixelAccurate = textAll.includes('pixel-accurate');
      const hasSeoConscious = textAll.includes('SEO-conscious frontend implementation');
      const hasOldPixel = textAll.includes('pixel-conscious');
      const hasOldSeo = textAll.includes('SEO-friendly');

      // Check individual tech tags have visual separation (border + padding + gap > 0)
      const tagsContainer = document.querySelector('.service-tech-tags');
      const tagGap = tagsContainer ? parseFloat(window.getComputedStyle(tagsContainer).gap) : 0;
      const firstTag = document.querySelector('.service-card .tech-tag');
      const tagRadius = firstTag ? parseFloat(window.getComputedStyle(firstTag).borderRadius) : 0;
      const tagPadding = firstTag ? parseFloat(window.getComputedStyle(firstTag).paddingLeft) : 0;

      // Row alignment check for cards
      const rowMetrics = cards.map((c) => {
        const icon = c.querySelector('.service-icon-box')?.getBoundingClientRect();
        const title = c.querySelector('.service-title')?.getBoundingClientRect();
        const desc = c.querySelector('.service-desc')?.getBoundingClientRect();
        const deliv = c.querySelector('.deliverables-block')?.getBoundingClientRect();
        const foot = c.querySelector('.service-card-footer')?.getBoundingClientRect();
        return {
          iconTop: icon ? Math.round(icon.top) : 0,
          titleTop: title ? Math.round(title.top) : 0,
          descTop: desc ? Math.round(desc.top) : 0,
          delivTop: deliv ? Math.round(deliv.top) : 0,
          footTop: foot ? Math.round(foot.top) : 0,
        };
      });

      const primaryHref = document.querySelector('#services .cta-primary-btn')?.getAttribute('href');
      const secondaryHref = document.querySelector('#services .cta-secondary-btn')?.getAttribute('href');

      return {
        hasSection: !!section,
        hasContact: !!contact,
        hasProjectOrbit: !!projectOrbit,
        cardsCount: cards.length,
        gridCols,
        docOverflow,
        hasPixelAccurate,
        hasSeoConscious,
        hasOldPixel,
        hasOldSeo,
        tagGap,
        tagRadius,
        tagPadding,
        rowMetrics,
        primaryHref,
        secondaryHref,
      };
    });

    assert(check.hasSection && check.hasContact && check.hasProjectOrbit, `[${vp.name}] #services, #contact, and #project-orbit exist`);
    assert(check.cardsCount === 6, `[${vp.name}] All 6 service cards present`);
    assert(check.gridCols === vp.expectedCols, `[${vp.name}] Grid columns = ${check.gridCols} (expected ${vp.expectedCols})`);
    assert(!check.docOverflow, `[${vp.name}] Zero horizontal overflow`);
    assert(check.hasPixelAccurate && !check.hasOldPixel, `[${vp.name}] Refined to "pixel-accurate"`);
    assert(check.hasSeoConscious && !check.hasOldSeo, `[${vp.name}] Refined to "SEO-conscious frontend implementation"`);
    assert(check.tagGap >= 6 && check.tagRadius > 0 && check.tagPadding >= 8, `[${vp.name}] Individual separated technology pill tags`);
    assert(check.primaryHref === '#contact' && check.secondaryHref === '#project-orbit', `[${vp.name}] CTA hrefs are #contact and #project-orbit`);

    // Check desktop 3-col row alignment (cards 0,1,2 in row 1; cards 3,4,5 in row 2)
    if (vp.expectedCols === 3) {
      const r1 = check.rowMetrics.slice(0, 3);
      const r2 = check.rowMetrics.slice(3, 6);
      const aligned = (arr, key) => Math.max(...arr.map((m) => m[key])) - Math.min(...arr.map((m) => m[key])) <= 2;
      assert(
        aligned(r1, 'titleTop') && aligned(r1, 'descTop') && aligned(r1, 'delivTop') && aligned(r1, 'footTop'),
        `[${vp.name}] Row 1 cards aligned horizontally across all regions`
      );
      assert(
        aligned(r2, 'titleTop') && aligned(r2, 'descTop') && aligned(r2, 'delivTop') && aligned(r2, 'footTop'),
        `[${vp.name}] Row 2 cards aligned horizontally across all regions`
      );
    }

    if (vp.name === 'desktop-1440') {
      await page.screenshot({ path: 'test/screenshots/services-row1-1440.png' });
      await page.locator('#svc-modernization').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.screenshot({ path: 'test/screenshots/services-row2-cta-1440.png' });
    }
    if (vp.name === 'mobile-390') {
      await page.locator('#services .services-cta-banner').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.screenshot({ path: 'test/screenshots/services-cta-mobile-390.png' });
    }

    // Verify CTA buttons work on BOTH desktop and mobile
    if (vp.name === 'desktop-1440' || vp.name === 'mobile-390') {
      await page.locator('#services .cta-primary-btn').scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await page.locator('#services .cta-primary-btn').click();
      await page.waitForTimeout(1200);
      const contactVisible = await page.evaluate(() => {
        const r = document.getElementById('contact')?.getBoundingClientRect();
        return !!r && r.top >= -100 && r.top < window.innerHeight;
      });
      assert(contactVisible, `[${vp.name}] "Discuss Your Project" CTA navigates to #contact`);

      await page.locator('#services .cta-secondary-btn').scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await page.locator('#services .cta-secondary-btn').click();
      await page.waitForTimeout(2000);
      const orbitVisible = await page.evaluate(() => {
        const r = document.getElementById('project-orbit')?.getBoundingClientRect();
        return !!r && Math.abs(r.top) < 120;
      });
      assert(orbitVisible, `[${vp.name}] "Explore My Work" CTA navigates to #project-orbit`);
    }

    await page.close();
  }

  await browser.close();
  if (failures > 0) {
    console.error(`\nTOTAL FAILURES: ${failures}`);
    process.exit(1);
  }
  console.log('\nALL SERVICES REFINEMENT CHECKS PASSED (0 FAILURES)');
}

verifyServices().catch((err) => {
  console.error(err);
  process.exit(1);
});
