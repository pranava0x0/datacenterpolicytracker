"""Reader actions for the top navigation's section disclosure menus."""


def open_section_menu(page, selector):
    target = page.locator(selector)
    menu = target.evaluate("node => node.closest('.nav-submenu')?.id")
    if menu and not page.locator(f"#{menu}").is_visible():
        page.locator(f'[aria-controls="{menu}"]').click()
    return target


def select_section(page, selector):
    open_section_menu(page, selector).click()
