"""Reader actions for the current section's persistent subnav."""


def open_section_menu(page, selector):
    target = page.locator(selector)
    owner = target.evaluate("node => node.closest('.section-navigation')?.dataset.view")
    if owner and not page.locator(f"#sections-{owner}").is_visible():
        page.locator(f"#tab-{owner}").click()
    return target


def select_section(page, selector):
    open_section_menu(page, selector).click()
