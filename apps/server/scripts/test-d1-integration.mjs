import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { executeD1, runWrangler } from "./lib/d1-test-harness.mjs";
import {
  assertD1SchemaColumns,
  assertD1SchemaInventory,
  D1_SCHEMA_COLUMN_INVENTORY_QUERIES,
  D1_SCHEMA_INVENTORY_QUERY,
} from "./lib/d1-schema-inventory.mjs";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const persistTo = mkdtempSync(resolve(tmpdir(), "working-cv-d1-"));

try {
  runWrangler(serverRoot, persistTo, ["d1", "migrations", "apply", "working-cv-db"]);

  assertD1SchemaInventory(executeD1(serverRoot, persistTo, D1_SCHEMA_INVENTORY_QUERY));
  assertD1SchemaColumns(
    D1_SCHEMA_COLUMN_INVENTORY_QUERIES.flatMap(({ query }) =>
      executeD1(serverRoot, persistTo, query),
    ),
  );

  executeD1(
    serverRoot,
    persistTo,
    `INSERT INTO user (id, name, email, email_verified, username) VALUES ('user-1', 'Test User', 'test@example.com', 1, 'test-user');
     INSERT INTO session (id, expires_at, token, user_id) VALUES ('session-1', 4102444800, 'token-1', 'user-1');
     INSERT INTO account (id, account_id, provider_id, user_id) VALUES ('account-1', 'provider-account', 'github', 'user-1');
     INSERT INTO verification (id, identifier, value, expires_at, created_at) VALUES ('verification-1', 'test@example.com', 'value', 4102444800, 1786250000);
     INSERT INTO cv_document (user_id, payload, version) VALUES ('user-1', '{"ciphertext":"AAAAAAAAAAAAAAAAAAAAAA","keyId":"test-v1","nonce":"AAAAAAAAAAAAAAAA","version":1}', 1);
     INSERT INTO public_cv (user_id, payload, version, discoverable, display_name, headline, location) VALUES ('user-1', '{}', 1, 1, 'Test User', 'Engineer', 'Seoul');
    `,
  );

  assert.deepEqual(
    executeD1(serverRoot, persistTo, "SELECT preferred_locale FROM user WHERE id = 'user-1';"),
    [{ preferred_locale: "auto" }],
  );

  const counts = executeD1(
    serverRoot,
    persistTo,
    `SELECT
       (SELECT COUNT(*) FROM session) AS sessions,
       (SELECT COUNT(*) FROM account) AS accounts,
       (SELECT COUNT(*) FROM cv_document) AS documents,
       (SELECT COUNT(*) FROM public_cv) AS public_cvs;`,
  )[0];
  assert.deepEqual(counts, {
    sessions: 1,
    accounts: 1,
    documents: 1,
    public_cvs: 1,
  });

  const companyDirectoryCounts = executeD1(
    serverRoot,
    persistTo,
    `SELECT
       (SELECT COUNT(*) FROM company) AS companies,
       (SELECT COUNT(*) FROM company_name) AS company_names,
       (SELECT COUNT(*) FROM company_logo) AS company_logos;`,
  )[0];
  assert.deepEqual(companyDirectoryCounts, {
    companies: 148,
    company_names: 304,
    company_logos: 2,
  });

  const companyDirectoryCountries = executeD1(
    serverRoot,
    persistTo,
    `SELECT home_country_code, COUNT(*) AS companies
     FROM company
     GROUP BY home_country_code
     ORDER BY home_country_code;`,
  );
  assert.deepEqual(companyDirectoryCountries, [
    { companies: 2, home_country_code: "AU" },
    { companies: 1, home_country_code: "CA" },
    { companies: 2, home_country_code: "CH" },
    { companies: 12, home_country_code: "CN" },
    { companies: 7, home_country_code: "DE" },
    { companies: 1, home_country_code: "DK" },
    { companies: 1, home_country_code: "FI" },
    { companies: 3, home_country_code: "FR" },
    { companies: 4, home_country_code: "GB" },
    { companies: 3, home_country_code: "IN" },
    { companies: 12, home_country_code: "JP" },
    { companies: 44, home_country_code: "KR" },
    { companies: 4, home_country_code: "NL" },
    { companies: 3, home_country_code: "SE" },
    { companies: 2, home_country_code: "SG" },
    { companies: 3, home_country_code: "TW" },
    { companies: 44, home_country_code: "US" },
  ]);

  const schoolDirectoryCounts = executeD1(
    serverRoot,
    persistTo,
    `SELECT
       (SELECT COUNT(*) FROM school) AS schools,
       (SELECT COUNT(*) FROM school_name) AS school_names;`,
  )[0];
  assert.deepEqual(schoolDirectoryCounts, {
    schools: 175,
    school_names: 681,
  });

  const schoolDirectoryCountries = executeD1(
    serverRoot,
    persistTo,
    `SELECT home_country_code, COUNT(*) AS schools
     FROM school
     GROUP BY home_country_code
     ORDER BY home_country_code;`,
  );
  assert.deepEqual(schoolDirectoryCountries, [
    { home_country_code: "AU", schools: 6 },
    { home_country_code: "BE", schools: 1 },
    { home_country_code: "BR", schools: 1 },
    { home_country_code: "CA", schools: 4 },
    { home_country_code: "CH", schools: 2 },
    { home_country_code: "CN", schools: 20 },
    { home_country_code: "DE", schools: 4 },
    { home_country_code: "DK", schools: 1 },
    { home_country_code: "FI", schools: 1 },
    { home_country_code: "FR", schools: 3 },
    { home_country_code: "GB", schools: 9 },
    { home_country_code: "HK", schools: 3 },
    { home_country_code: "IN", schools: 4 },
    { home_country_code: "JP", schools: 20 },
    { home_country_code: "KR", schools: 55 },
    { home_country_code: "MX", schools: 1 },
    { home_country_code: "NL", schools: 3 },
    { home_country_code: "NZ", schools: 1 },
    { home_country_code: "SE", schools: 1 },
    { home_country_code: "SG", schools: 2 },
    { home_country_code: "TW", schools: 3 },
    { home_country_code: "US", schools: 30 },
  ]);

  const localizedCompany = executeD1(
    serverRoot,
    persistTo,
    `SELECT company.id, company.website_url, company_name.name
     FROM company_name
     INNER JOIN company ON company.id = company_name.company_id
     WHERE company.status = 'active'
       AND company_name.normalized_name LIKE '삼성%'
     ORDER BY company_name.normalized_name
     LIMIT 8;`,
  );
  assert.deepEqual(localizedCompany, [
    {
      id: "samsung-sds",
      name: "삼성SDS",
      website_url: "https://www.samsungsds.com/",
    },
    {
      id: "samsung-biologics",
      name: "삼성바이오로직스",
      website_url: "https://samsungbiologics.com/",
    },
    {
      id: "samsung-electronics",
      name: "삼성전자",
      website_url: "https://www.samsung.com/",
    },
  ]);

  const localizedSchool = executeD1(
    serverRoot,
    persistTo,
    `SELECT school.id, school.website_url, school_name.name
     FROM school_name
     INNER JOIN school ON school.id = school_name.school_id
     WHERE school.status = 'active'
       AND school_name.normalized_name LIKE '서울대%'
     ORDER BY school_name.normalized_name
     LIMIT 8;`,
  );
  assert.deepEqual(localizedSchool, [
    {
      id: "seoul-national-university",
      name: "서울대",
      website_url: "https://www.snu.ac.kr/",
    },
    {
      id: "seoul-national-university",
      name: "서울대학교",
      website_url: "https://www.snu.ac.kr/",
    },
  ]);

  const internationalSchools = executeD1(
    serverRoot,
    persistTo,
    `SELECT school.id, school.home_country_code, school_name.locale, school_name.name
     FROM school_name
     INNER JOIN school ON school.id = school_name.school_id
     WHERE school.status = 'active'
       AND (
         school_name.normalized_name LIKE '하버드대%'
         OR school_name.normalized_name LIKE '清华%'
         OR school_name.normalized_name LIKE '清華%'
         OR school_name.normalized_name LIKE '東京大%'
       )
     ORDER BY school.id, school_name.locale, school_name.normalized_name;`,
  );
  assert.deepEqual(internationalSchools, [
    {
      home_country_code: "US",
      id: "harvard-university",
      locale: "ko",
      name: "하버드대",
    },
    {
      home_country_code: "US",
      id: "harvard-university",
      locale: "ko",
      name: "하버드대학교",
    },
    {
      home_country_code: "CN",
      id: "tsinghua-university",
      locale: "zh-Hans",
      name: "清华大学",
    },
    {
      home_country_code: "CN",
      id: "tsinghua-university",
      locale: "zh-Hant",
      name: "清華大學",
    },
    {
      home_country_code: "JP",
      id: "university-of-tokyo",
      locale: "ja",
      name: "東京大学",
    },
  ]);

  const schoolDirectoryTypes = executeD1(
    serverRoot,
    persistTo,
    `SELECT school_type, COUNT(*) AS schools
     FROM school
     GROUP BY school_type
     ORDER BY school_type;`,
  );
  assert.deepEqual(schoolDirectoryTypes, [
    { school_type: "high-school", schools: 2 },
    { school_type: "other", schools: 7 },
    { school_type: "university", schools: 165 },
    { school_type: "vocational", schools: 1 },
  ]);

  const expandedDirectories = executeD1(
    serverRoot,
    persistTo,
    `SELECT 'company' AS directory, company.id, company_name.locale, company_name.name
     FROM company_name
     INNER JOIN company ON company.id = company_name.company_id
     WHERE company_name.normalized_name IN ('canva', 'foxconn', 'tsmc', '台積電', '聯發科技')
     UNION ALL
     SELECT 'school' AS directory, school.id, school_name.locale, school_name.name
     FROM school_name
     INNER JOIN school ON school.id = school_name.school_id
     WHERE school_name.normalized_name IN ('42경산', 'usp', '옥스퍼드대', '카네기멜런대', '國立清華大學', '香港大學')
     ORDER BY directory, id, locale, name;`,
  );
  assert.deepEqual(expandedDirectories, [
    { directory: "company", id: "canva", locale: "en", name: "Canva" },
    { directory: "company", id: "hon-hai-precision-industry", locale: "en", name: "Foxconn" },
    { directory: "company", id: "mediatek", locale: "zh-Hant", name: "聯發科技" },
    { directory: "company", id: "tsmc", locale: "en", name: "TSMC" },
    { directory: "company", id: "tsmc", locale: "ko", name: "TSMC" },
    { directory: "company", id: "tsmc", locale: "zh-Hant", name: "台積電" },
    { directory: "school", id: "42-gyeongsan", locale: "ko", name: "42경산" },
    {
      directory: "school",
      id: "carnegie-mellon-university",
      locale: "ko",
      name: "카네기멜런대",
    },
    {
      directory: "school",
      id: "national-tsing-hua-university",
      locale: "zh-Hant",
      name: "國立清華大學",
    },
    {
      directory: "school",
      id: "university-of-hong-kong",
      locale: "zh-Hant",
      name: "香港大學",
    },
    { directory: "school", id: "university-of-oxford", locale: "ko", name: "옥스퍼드대" },
    { directory: "school", id: "university-of-sao-paulo", locale: "en", name: "USP" },
    { directory: "school", id: "university-of-sao-paulo", locale: "ko", name: "USP" },
  ]);

  const rankedCompanies = executeD1(
    serverRoot,
    persistTo,
    `SELECT company.id
     FROM company_name
     INNER JOIN company ON company.id = company_name.company_id
     WHERE company.status = 'active'
       AND company_name.normalized_name >= '삼성'
       AND company_name.normalized_name < '삼성￿'
     ORDER BY
       CASE WHEN company_name.normalized_name = '삼성' THEN 0 ELSE 1 END,
       CASE WHEN company_name.locale = 'ko' THEN 0 ELSE 1 END,
       CASE WHEN company_name.is_primary = 1 THEN 0 ELSE 1 END,
       company.search_priority DESC,
       company_name.normalized_name
     LIMIT 8;`,
  );
  assert.deepEqual(rankedCompanies, [
    { id: "samsung-electronics" },
    { id: "samsung-sds" },
    { id: "samsung-biologics" },
  ]);

  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO company (id, home_country_code, website_url, normalized_domain, status, source_type, source_reference) VALUES ('invalid-country', 'KOR', 'https://example.com/', 'example.com', 'active', 'official-site', 'https://example.com/');",
    ),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "UPDATE company SET search_priority = 1001 WHERE id = 'naver';",
    ),
  );
  assert.throws(() =>
    executeD1(serverRoot, persistTo, "UPDATE school SET search_priority = -1 WHERE id = 'kaist';"),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO school (id, home_country_code, website_url, normalized_domain, school_type, status, source_type, source_reference) VALUES ('invalid-school', 'KR', 'https://example.edu/', 'example.edu', 'academy', 'active', 'official-site', 'https://example.edu/');",
    ),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO school_name (school_id, locale, name, normalized_name, kind, is_primary) VALUES ('kaist', 'fr', 'KAIST', 'kaist', 'primary', 1);",
    ),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO company_name (company_id, locale, name, normalized_name, kind, is_primary) VALUES ('naver', 'fr', 'Naver', 'naver', 'primary', 1);",
    ),
  );

  const publicLookupPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT public_cv.payload, public_cv.version, user.id
     FROM user
     INNER JOIN public_cv ON public_cv.user_id = user.id
     WHERE user.username = 'test-user'
     LIMIT 1;`,
  ).map(({ detail }) => detail);
  assert(publicLookupPlan.some((detail) => detail.includes("user_username_unique")));
  assert(publicLookupPlan.some((detail) => detail.includes("sqlite_autoindex_public_cv_1")));

  const exploreLookupPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT public_cv.display_name, public_cv.headline, public_cv.location, user.username
     FROM public_cv
     INNER JOIN user ON user.id = public_cv.user_id
     WHERE public_cv.discoverable = 1
     ORDER BY user.username
     LIMIT 25;`,
  ).map(({ detail }) => detail);
  assert(exploreLookupPlan.some((detail) => detail.includes("public_cv_discoverable")));

  const recentLookupPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT public_cv.display_name, public_cv.headline, public_cv.location, user.username
     FROM public_cv
     INNER JOIN user ON user.id = public_cv.user_id
     WHERE public_cv.discoverable = 1 AND public_cv.public_url_enabled = 1
     ORDER BY public_cv.updated_at DESC
     LIMIT 15;`,
  ).map(({ detail }) => detail);
  assert(
    recentLookupPlan.some((detail) => detail.includes("public_cv_discoverable_updated_at_idx")),
  );

  const accountLookupPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT id
     FROM account
     WHERE provider_id = 'github' AND account_id = 'provider-account'
     LIMIT 1;`,
  ).map(({ detail }) => detail);
  assert(accountLookupPlan.some((detail) => detail.includes("account_provider_id_account_id_idx")));

  const verificationLookupPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT id
     FROM verification
     WHERE identifier = 'test@example.com'
     ORDER BY created_at DESC
     LIMIT 1;`,
  ).map(({ detail }) => detail);
  assert(
    verificationLookupPlan.some((detail) =>
      detail.includes("verification_identifier_created_at_idx"),
    ),
  );
  assert(!verificationLookupPlan.some((detail) => detail.includes("USE TEMP B-TREE")));

  const companySearchPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT company_id
     FROM company_name
     WHERE normalized_name >= '네이버' AND normalized_name < '네이버￿'
     LIMIT 8;`,
  ).map(({ detail }) => detail);
  assert(companySearchPlan.some((detail) => detail.includes("company_name_normalized_name_idx")));

  const schoolSearchPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN
     SELECT school_id
     FROM school_name
     WHERE normalized_name >= '서울' AND normalized_name < '서울￿'
     LIMIT 8;`,
  ).map(({ detail }) => detail);
  assert(schoolSearchPlan.some((detail) => detail.includes("school_name_normalized_name_idx")));

  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO user (id, name, email, email_verified) VALUES ('user-2', 'Duplicate', 'test@example.com', 0);",
    ),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO cv_document (user_id, payload, version) VALUES ('user-1', '{}', 1);",
    ),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO cv_document (user_id, payload, version) VALUES ('user-2', 'not-json', 1);",
    ),
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      "INSERT INTO cv_document (user_id, payload, version) VALUES ('user-2', '{}', 1);",
    ),
  );

  executeD1(serverRoot, persistTo, "DELETE FROM user WHERE id = 'user-1';");
  const cascaded = executeD1(
    serverRoot,
    persistTo,
    `SELECT
       (SELECT COUNT(*) FROM session) AS sessions,
       (SELECT COUNT(*) FROM account) AS accounts,
       (SELECT COUNT(*) FROM cv_document) AS documents,
       (SELECT COUNT(*) FROM public_cv) AS public_cvs;`,
  )[0];
  assert.deepEqual(cascaded, {
    sessions: 0,
    accounts: 0,
    documents: 0,
    public_cvs: 0,
  });
  executeD1(
    serverRoot,
    persistTo,
    `INSERT INTO user (id, name, email, email_verified, username) VALUES ('directory-grace', 'Grace Hopper', 'grace@example.com', 1, 'grace');
     INSERT INTO public_cv (user_id, payload, version, discoverable, display_name, headline, location) VALUES ('directory-grace', '{}', 1, 1, 'Grace Hopper', 'Compiler engineer 100% remote', 'Busan');
     INSERT INTO user (id, name, email, email_verified, username) VALUES ('directory-ada', 'Ada Lovelace', 'ada@example.com', 1, 'ada');
     INSERT INTO public_cv (user_id, payload, version, discoverable, display_name, headline, location) VALUES ('directory-ada', '{}', 1, 1, 'Ada Lovelace', 'Engineer', 'Seoul');
     INSERT INTO user (id, name, email, email_verified, username) VALUES ('directory-hidden', 'Hidden Person', 'hidden@example.com', 1, 'hidden');
     INSERT INTO public_cv (user_id, payload, version, discoverable, display_name, headline, location) VALUES ('directory-hidden', '{}', 1, 0, 'Hidden Person', 'Engineer', 'Seoul');
    `,
  );

  const directoryMatch = (search, location) =>
    executeD1(
      serverRoot,
      persistTo,
      `SELECT user.username AS username
       FROM public_cv
       JOIN user ON user.id = public_cv.user_id
       WHERE public_cv.discoverable = 1
         AND public_cv.user_id LIKE 'directory-%'
         AND (${search === null ? "1" : `(lower(user.username) LIKE lower('${search}') ESCAPE '\\' OR lower(public_cv.display_name) LIKE lower('${search}') ESCAPE '\\' OR lower(public_cv.headline) LIKE lower('${search}') ESCAPE '\\')`})
         AND (${location === null ? "1" : `lower(public_cv.location) LIKE lower('${location}') ESCAPE '\\'`})
       ORDER BY user.username;`,
    ).map((row) => row.username);

  assert.deepEqual(directoryMatch(null, null), ["ada", "grace"]);
  assert.deepEqual(directoryMatch("%ENGINEER%", null), ["ada", "grace"]);
  assert.deepEqual(directoryMatch("%compiler%", null), ["grace"]);
  assert.deepEqual(directoryMatch("%lovelace%", null), ["ada"]);
  assert.deepEqual(directoryMatch(null, "%seoul%"), ["ada"]);
  assert.deepEqual(directoryMatch("%engineer%", "%busan%"), ["grace"]);
  assert.deepEqual(directoryMatch("%100\\%%", null), ["grace"]);
  assert.deepEqual(directoryMatch("%engineer\\_%", null), []);
  assert.deepEqual(directoryMatch("%engineer_%", null), ["grace"]);

  const countView = (userId, hour, visitorHash) => {
    const day = hour.slice(0, 10);
    const inserted = executeD1(
      serverRoot,
      persistTo,
      `INSERT INTO cv_view_visitor (user_id, day, visitor_hash) VALUES ('${userId}', '${day}', '${visitorHash}')
       ON CONFLICT DO NOTHING RETURNING visitor_hash;`,
    );
    const isNew = inserted.length > 0 ? 1 : 0;
    const insertedHour = executeD1(
      serverRoot,
      persistTo,
      `INSERT INTO cv_view_visitor_hour (user_id, hour, visitor_hash) VALUES ('${userId}', '${hour}', '${visitorHash}')
       ON CONFLICT DO NOTHING RETURNING visitor_hash;`,
    );
    const isNewHour = insertedHour.length > 0 ? 1 : 0;
    executeD1(
      serverRoot,
      persistTo,
      `INSERT INTO cv_view_daily (user_id, day, views, uniques) VALUES ('${userId}', '${day}', 1, ${isNew})
       ON CONFLICT (user_id, day) DO UPDATE SET views = views + 1, uniques = uniques + ${isNew};`,
    );
    executeD1(
      serverRoot,
      persistTo,
      `INSERT INTO cv_view_hourly (user_id, hour, views, uniques) VALUES ('${userId}', '${hour}', 1, ${isNewHour})
       ON CONFLICT (user_id, hour) DO UPDATE SET views = views + 1, uniques = uniques + ${isNewHour};`,
    );
  };

  const readDaily = (userId) =>
    executeD1(
      serverRoot,
      persistTo,
      `SELECT day, views, uniques FROM cv_view_daily WHERE user_id = '${userId}' ORDER BY day;`,
    );

  countView("directory-ada", "2026-08-22T09", "visitor-a");
  countView("directory-ada", "2026-08-22T09", "visitor-a");
  countView("directory-ada", "2026-08-22T10", "visitor-b");
  countView("directory-ada", "2026-08-23T01", "visitor-a");

  // A repeat visit on the same day still counts as a view but not as a unique visitor.
  assert.deepEqual(readDaily("directory-ada"), [
    { day: "2026-08-22", views: 3, uniques: 2 },
    { day: "2026-08-23", views: 1, uniques: 1 },
  ]);

  // The same visitor is unique again once the day rolls over.
  countView("directory-grace", "2026-08-22T09", "visitor-a");
  assert.deepEqual(readDaily("directory-grace"), [{ day: "2026-08-22", views: 1, uniques: 1 }]);

  // An hourly bucket counts a visitor once per hour, not once per day.
  countView("directory-ada", "2026-08-22T11", "visitor-a");
  assert.deepEqual(
    executeD1(
      serverRoot,
      persistTo,
      `SELECT hour, views, uniques FROM cv_view_hourly WHERE user_id = 'directory-ada' ORDER BY hour;`,
    ),
    [
      { hour: "2026-08-22T09", views: 2, uniques: 1 },
      { hour: "2026-08-22T10", views: 1, uniques: 1 },
      { hour: "2026-08-22T11", views: 1, uniques: 1 },
      { hour: "2026-08-23T01", views: 1, uniques: 1 },
    ],
  );

  // Summing those buckets would double count visitor-a, so a window counts rows.
  assert.deepEqual(
    executeD1(
      serverRoot,
      persistTo,
      `SELECT count(DISTINCT visitor_hash) AS uniques FROM cv_view_visitor_hour
       WHERE user_id = 'directory-ada' AND hour >= '2026-08-22T09';`,
    ),
    [{ uniques: 2 }],
  );

  // Pruning old de-duplication keys must not disturb the aggregates.
  executeD1(serverRoot, persistTo, `DELETE FROM cv_view_visitor WHERE day < '2026-08-23';`);
  assert.deepEqual(readDaily("directory-ada"), [
    { day: "2026-08-22", views: 4, uniques: 2 },
    { day: "2026-08-23", views: 1, uniques: 1 },
  ]);

  // A salt exists once per day and is dropped with the rows it protected.
  executeD1(
    serverRoot,
    persistTo,
    `INSERT INTO cv_view_salt (day, salt) VALUES ('2026-08-22', 'salt-a') ON CONFLICT DO NOTHING;
     INSERT INTO cv_view_salt (day, salt) VALUES ('2026-08-22', 'salt-b') ON CONFLICT DO NOTHING;`,
  );
  assert.deepEqual(
    executeD1(serverRoot, persistTo, `SELECT day, salt FROM cv_view_salt ORDER BY day;`),
    [{ day: "2026-08-22", salt: "salt-a" }],
  );
  executeD1(serverRoot, persistTo, `DELETE FROM cv_view_salt WHERE day < '2026-08-23';`);
  assert.deepEqual(
    executeD1(serverRoot, persistTo, `SELECT count(*) AS total FROM cv_view_salt;`),
    [{ total: 0 }],
  );

  // Deleting the account must take its view history with it.
  executeD1(serverRoot, persistTo, `DELETE FROM user WHERE id = 'directory-ada';`);
  assert.deepEqual(readDaily("directory-ada"), []);
  assert.deepEqual(
    executeD1(
      serverRoot,
      persistTo,
      `SELECT count(*) AS total FROM cv_view_visitor WHERE user_id = 'directory-ada';`,
    ),
    [{ total: 0 }],
  );
  assert.deepEqual(
    executeD1(
      serverRoot,
      persistTo,
      `SELECT count(*) AS total FROM cv_view_visitor_hour WHERE user_id = 'directory-ada';`,
    ),
    [{ total: 0 }],
  );
  // Share links: the token must be unique and must not be reused across accounts.
  executeD1(
    serverRoot,
    persistTo,
    `INSERT INTO user (id, name, email, email_verified, username) VALUES ('share-ivy', 'Ivy', 'ivy@example.com', 1, 'ivy');
     INSERT INTO public_cv (user_id, payload, version, discoverable, public_url_enabled, share_token) VALUES ('share-ivy', '{}', 1, 0, 0, 'share-token-ivy');
     INSERT INTO user (id, name, email, email_verified, username) VALUES ('share-jack', 'Jack', 'jack@example.com', 1, 'jack');
     INSERT INTO public_cv (user_id, payload, version, discoverable, public_url_enabled, share_token) VALUES ('share-jack', '{}', 1, 0, 1, 'share-token-jack');`,
  );
  assert.throws(() =>
    executeD1(
      serverRoot,
      persistTo,
      `UPDATE public_cv SET share_token = 'share-token-ivy' WHERE user_id = 'share-jack';`,
    ),
  );

  // An unlisted CV answers to its share token but never to its username.
  assert.deepEqual(
    executeD1(
      serverRoot,
      persistTo,
      `SELECT user_id FROM public_cv
       INNER JOIN user ON user.id = public_cv.user_id
       WHERE user.username = 'ivy' AND public_cv.public_url_enabled = 1;`,
    ),
    [],
  );
  assert.deepEqual(
    executeD1(
      serverRoot,
      persistTo,
      `SELECT user_id FROM public_cv WHERE share_token = 'share-token-ivy';`,
    ),
    [{ user_id: "share-ivy" }],
  );

  // The share token lookup must use its unique index rather than scanning the table.
  const shareLookupPlan = executeD1(
    serverRoot,
    persistTo,
    `EXPLAIN QUERY PLAN SELECT user_id FROM public_cv WHERE share_token = 'share-token-ivy';`,
  ).map((row) => row.detail);
  assert(shareLookupPlan.some((detail) => detail.includes("public_cv_share_token_idx")));

  // Rows created before share links existed must default to the public address staying on.
  executeD1(
    serverRoot,
    persistTo,
    `INSERT INTO user (id, name, email, email_verified, username) VALUES ('share-kim', 'Kim', 'kim@example.com', 1, 'kim');
     INSERT INTO public_cv (user_id, payload, version) VALUES ('share-kim', '{}', 1);`,
  );
  assert.deepEqual(
    executeD1(
      serverRoot,
      persistTo,
      `SELECT public_url_enabled, share_token FROM public_cv WHERE user_id = 'share-kim';`,
    ),
    [{ public_url_enabled: 1, share_token: null }],
  );
} finally {
  rmSync(persistTo, { force: true, recursive: true });
}
