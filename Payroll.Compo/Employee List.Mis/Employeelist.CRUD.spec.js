const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://theabbapayroll.com';
const DEFAULT_EMAIL = 'yahshuabba.ecpmac@gmail.com';
const DEFAULT_PASSWORD = 'Test1@56';

// --- Shared Constants (Unique per test run) ---
const uniqueId = Date.now();
const SHARED_EMP_FIRST_NAME = `SharedFN-${uniqueId}`;
const SHARED_EMP_LAST_NAME = `SharedLN-${uniqueId}`;
const HIRED_DATE = '02/16/2023';

// ✅ Login helper
async function loginPayroll(page, email = DEFAULT_EMAIL, password = DEFAULT_PASSWORD) {
  await page.goto(`${BASE_URL}/login`);
  await page.getByRole('textbox', { name: /Email/i }).fill(email);
  await page.getByRole('textbox', { name: /Password/i }).fill(password);
  await page.getByRole('button', { name: /Sign In/i }).click();
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/(dashboard|\/)$/);
  await expect(page.getByRole('heading', { name: /Dashboard/i })).toBeVisible();
}

// --- Improved Helper: Select Dropdown Option ---
async function selectDropdown(page, labelText, optionText) {
  const combobox = page.locator(`label:has-text("${labelText}")`).locator('..').locator('div[role="combobox"]');
  await combobox.click();
  const option = page.getByRole('option', { name: optionText });
  await option.waitFor({ state: 'visible', timeout: 5000 });
  await option.click();
}

// --- Helper: Create Employee ---
async function createEmployee(page, firstName, lastName, employeeId) {
  await page.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('textbox', { name: 'Enter First Name...' }).fill(firstName);
  await page.getByRole('textbox', { name: 'Enter Last Name...' }).fill(lastName);
  await page.getByRole('textbox', { name: 'Datepicker input' }).fill(HIRED_DATE);
  await page.getByRole('textbox', { name: '000' }).fill(employeeId);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('link', { name: 'Job Information' }).click();
  await selectDropdown(page, 'Payroll Schedule', 'Quincenal');
  await selectDropdown(page, 'Department', 'Logistics');
  await selectDropdown(page, 'Position', 'Admin');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('link', { name: 'Other Details' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Employee added successfully')).toBeVisible();
  return `${lastName}, ${firstName}`;
}

// --- Test Suite for Employee CRUD ---
test.describe('Employee CRUD Suite (Serial)', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedEmployeeFullName = '';

  test.beforeEach(async ({ page }) => {
    await loginPayroll(page);
    await page.locator('span:has-text("Employees")').first().click();
    const nav = page.locator('nav');
    await nav.getByRole('link', { name: 'List' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: 'Employee List' })).toBeVisible();
  });

  // --- CREATE ---
  test('EMP-001 | Create Employee', async ({ page }) => {
    sharedEmployeeFullName = await createEmployee(
      page,
      SHARED_EMP_FIRST_NAME,
      SHARED_EMP_LAST_NAME,
      `SEMP${uniqueId}`
    );

    await page.getByPlaceholder('Search employees, payroll, reports...').fill(SHARED_EMP_FIRST_NAME);
    await expect(page.getByText(sharedEmployeeFullName)).toBeVisible();
    await expect(page.getByText(/Total Records:/, { exact: false })).toBeVisible();
    await expect(page.locator("//div[@class='bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm']//div[@class='p-4']")).toBeVisible();
  });

  // --- READ ---
  test('EMP-002 | Read Employee List', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Employee List' })).toBeVisible();
    await expect(page.locator('table tbody tr').first()).toBeVisible();

    const searchText = 'Admin';
    await page.getByPlaceholder('Search employees, payroll, reports...').fill(searchText);
    await expect(page.locator(`table tbody tr:has(td:text-is("${searchText}"))`).first()).toBeVisible();

    await expect(page.getByText(/Total Records:/, { exact: false })).toBeVisible();
  });

  // --- UPDATE ---
  // --- UPDATE (Fixed: Create new employee then update) ---
test('EMP-003 | Update Employee', async ({ page }) => {
  // Step 1: Create a new employee to edit
  const tempFirstName = `TempFN-${uniqueId}`;
  const tempLastName = `TempLN-${uniqueId}`;
  const tempEmpId = `TEMP${uniqueId}`;
  const tempFullName = await createEmployee(page, tempFirstName, tempLastName, tempEmpId);

  // Step 2: Search for the newly created employee
  await page.getByPlaceholder('Search employees, payroll, reports...').fill(tempFirstName);
  const employeeRow = page.locator(`table tbody tr:has(td:text-is("${tempFullName}"))`);

  // Step 3: Wait, scroll, and click Edit
  await employeeRow.waitFor({ state: 'visible', timeout: 10000 });
  await employeeRow.scrollIntoViewIfNeeded();
  await employeeRow.getByRole('button', { name: '' }).first().click();

  // Step 4: Update name
  const newFirstName = 'UpdatedFN';
  const newLastName = 'UpdatedLN';
  const updatedFullName = `${newLastName}, ${newFirstName}`;
  await page.getByRole('textbox', { name: 'Enter First Name...' }).fill(newFirstName);
  await page.getByRole('textbox', { name: 'Enter Last Name...' }).fill(newLastName);
  await page.getByRole('button', { name: 'Save' }).click();

  // Step 5: Verify update
  await page.getByPlaceholder('Search employees, payroll, reports...').fill(newFirstName);
  await expect(page.getByText(updatedFullName)).toBeVisible();

  console.log(`Update successful: ${updatedFullName}`);
});


  // --- DELETE ---
  test('EMP-004 | Delete Employee', async ({ page }) => {
  // Step 0: Create a temporary employee to delete
  const tempFirstName = `DelFN-${uniqueId}`;
  const tempLastName = `DelLN-${uniqueId}`;
  const tempEmpId = `DEL${uniqueId}`;
  const tempFullName = await createEmployee(page, tempFirstName, tempLastName, tempEmpId);

  // Step 1: Search for the newly created employee
  await page.getByPlaceholder('Search employees, payroll, reports...').fill(tempFirstName);
  const employeeRow = page.locator(`table tbody tr:has(td:text-is("${tempFullName}"))`);

  await employeeRow.waitFor({ state: 'visible', timeout: 10000 });
  await employeeRow.scrollIntoViewIfNeeded();

  // Step 2: Click Delete
  await employeeRow.getByRole('button', { name: '' }).first().click();

  // Step 3: Enter reason for deletion
  await page.getByRole('textbox', { name: 'Enter reason...' }).fill('Test delete');

  // Step 4: Click Save/Delete confirmation
  await page.getByRole('button', { name: 'Yes' }).click();

  // Step 5: Wait for success message
  await expect(page.getByText('Employee deleted successfully')).toBeVisible();
});

});
