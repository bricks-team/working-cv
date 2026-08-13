UPDATE public_cv
SET payload = json_set(
  payload,
  '$.positions',
  json((
    SELECT json_group_array(json(
      json_remove(
        json_set(
          position.value,
          '$.description',
          (
            SELECT CASE
              WHEN COUNT(*) = 0 THEN NULL
              ELSE group_concat(content, char(10) || char(10))
            END
            FROM (
              SELECT 1 AS part_order, trim(json_extract(position.value, '$.description')) AS content
              WHERE json_type(position.value, '$.description') = 'text'
                AND trim(json_extract(position.value, '$.description')) <> ''
              UNION ALL
              SELECT 2, trim(json_extract(position.value, '$.summary'))
              WHERE json_type(position.value, '$.summary') = 'text'
                AND trim(json_extract(position.value, '$.summary')) <> ''
              UNION ALL
              SELECT 3, group_concat('- ' || trim(highlight.value), char(10))
              FROM json_each(position.value, '$.highlights') AS highlight
              WHERE highlight.type = 'text' AND trim(highlight.value) <> ''
              HAVING COUNT(*) > 0
              ORDER BY part_order
            )
          ),
          '$.employmentType',
          coalesce(json_extract(position.value, '$.employmentType'), 'full-time')
        ),
        '$.summary',
        '$.highlights'
      )
    ))
    FROM json_each(public_cv.payload, '$.positions') AS position
  ))
)
WHERE json_type(payload, '$.positions') = 'array';

INSERT INTO company (
  id,
  home_country_code,
  website_url,
  normalized_domain,
  status,
  source_type,
  source_reference
) VALUES
  ('hyundai-mobis', 'KR', 'https://www.mobis.com/', 'mobis.com', 'active', 'official-site', 'https://www.mobis.com/'),
  ('samsung-biologics', 'KR', 'https://samsungbiologics.com/', 'samsungbiologics.com', 'active', 'official-site', 'https://samsungbiologics.com/'),
  ('celltrion', 'KR', 'https://www.celltrion.com/', 'celltrion.com', 'active', 'official-site', 'https://www.celltrion.com/'),
  ('hanwha-aerospace', 'KR', 'https://www.hanwhaaerospace.com/', 'hanwhaaerospace.com', 'active', 'official-site', 'https://www.hanwhaaerospace.com/'),
  ('naver-cloud', 'KR', 'https://www.navercloudcorp.com/', 'navercloudcorp.com', 'active', 'official-site', 'https://www.navercloudcorp.com/'),
  ('dunamu', 'KR', 'https://www.dunamu.com/', 'dunamu.com', 'active', 'official-site', 'https://www.dunamu.com/'),
  ('bucketplace', 'KR', 'https://www.bucketplace.com/', 'bucketplace.com', 'active', 'official-site', 'https://www.bucketplace.com/'),
  ('socar', 'KR', 'https://www.socarcorp.kr/', 'socarcorp.kr', 'active', 'official-site', 'https://www.socarcorp.kr/'),
  ('zigbang', 'KR', 'https://company.zigbang.com/', 'company.zigbang.com', 'active', 'official-site', 'https://company.zigbang.com/'),
  ('hyperconnect', 'KR', 'https://hyperconnect.com/', 'hyperconnect.com', 'active', 'official-site', 'https://hyperconnect.com/'),
  ('moloco', 'US', 'https://www.moloco.com/', 'moloco.com', 'active', 'official-site', 'https://www.moloco.com/'),
  ('sendbird', 'US', 'https://sendbird.com/', 'sendbird.com', 'active', 'official-site', 'https://sendbird.com/'),
  ('anthropic', 'US', 'https://www.anthropic.com/', 'anthropic.com', 'active', 'official-site', 'https://www.anthropic.com/'),
  ('databricks', 'US', 'https://www.databricks.com/', 'databricks.com', 'active', 'official-site', 'https://www.databricks.com/'),
  ('snowflake', 'US', 'https://www.snowflake.com/', 'snowflake.com', 'active', 'official-site', 'https://www.snowflake.com/'),
  ('datadog', 'US', 'https://www.datadoghq.com/', 'datadoghq.com', 'active', 'official-site', 'https://www.datadoghq.com/'),
  ('shopify', 'CA', 'https://www.shopify.com/', 'shopify.com', 'active', 'official-site', 'https://www.shopify.com/'),
  ('zoom', 'US', 'https://www.zoom.com/', 'zoom.com', 'active', 'official-site', 'https://www.zoom.com/'),
  ('discord', 'US', 'https://discord.com/', 'discord.com', 'active', 'official-site', 'https://discord.com/'),
  ('reddit', 'US', 'https://www.redditinc.com/', 'redditinc.com', 'active', 'official-site', 'https://www.redditinc.com/'),
  ('palantir', 'US', 'https://www.palantir.com/', 'palantir.com', 'active', 'official-site', 'https://www.palantir.com/'),
  ('ibm', 'US', 'https://www.ibm.com/', 'ibm.com', 'active', 'official-site', 'https://www.ibm.com/'),
  ('oracle', 'US', 'https://www.oracle.com/', 'oracle.com', 'active', 'official-site', 'https://www.oracle.com/'),
  ('intel', 'US', 'https://www.intel.com/', 'intel.com', 'active', 'official-site', 'https://www.intel.com/'),
  ('amd', 'US', 'https://www.amd.com/', 'amd.com', 'active', 'official-site', 'https://www.amd.com/');

INSERT INTO company_name (company_id, locale, name, normalized_name, kind, is_primary) VALUES
  ('hyundai-mobis', 'en', 'Hyundai Mobis', 'hyundai mobis', 'primary', 1),
  ('hyundai-mobis', 'ko', '현대모비스', '현대모비스', 'primary', 1),
  ('samsung-biologics', 'en', 'Samsung Biologics', 'samsung biologics', 'primary', 1),
  ('samsung-biologics', 'ko', '삼성바이오로직스', '삼성바이오로직스', 'primary', 1),
  ('celltrion', 'en', 'Celltrion', 'celltrion', 'primary', 1),
  ('celltrion', 'ko', '셀트리온', '셀트리온', 'primary', 1),
  ('hanwha-aerospace', 'en', 'Hanwha Aerospace', 'hanwha aerospace', 'primary', 1),
  ('hanwha-aerospace', 'ko', '한화에어로스페이스', '한화에어로스페이스', 'primary', 1),
  ('naver-cloud', 'en', 'NAVER Cloud', 'naver cloud', 'primary', 1),
  ('naver-cloud', 'ko', '네이버클라우드', '네이버클라우드', 'primary', 1),
  ('dunamu', 'en', 'Dunamu', 'dunamu', 'primary', 1),
  ('dunamu', 'ko', '두나무', '두나무', 'primary', 1),
  ('bucketplace', 'en', 'Bucketplace', 'bucketplace', 'primary', 1),
  ('bucketplace', 'ko', '버킷플레이스', '버킷플레이스', 'primary', 1),
  ('bucketplace', 'ko', '오늘의집', '오늘의집', 'alias', 0),
  ('socar', 'en', 'SOCAR', 'socar', 'primary', 1),
  ('socar', 'ko', '쏘카', '쏘카', 'primary', 1),
  ('zigbang', 'en', 'Zigbang', 'zigbang', 'primary', 1),
  ('zigbang', 'ko', '직방', '직방', 'primary', 1),
  ('hyperconnect', 'en', 'Hyperconnect', 'hyperconnect', 'primary', 1),
  ('hyperconnect', 'ko', '하이퍼커넥트', '하이퍼커넥트', 'primary', 1),
  ('moloco', 'en', 'Moloco', 'moloco', 'primary', 1),
  ('sendbird', 'en', 'Sendbird', 'sendbird', 'primary', 1),
  ('anthropic', 'en', 'Anthropic', 'anthropic', 'primary', 1),
  ('databricks', 'en', 'Databricks', 'databricks', 'primary', 1),
  ('snowflake', 'en', 'Snowflake', 'snowflake', 'primary', 1),
  ('datadog', 'en', 'Datadog', 'datadog', 'primary', 1),
  ('shopify', 'en', 'Shopify', 'shopify', 'primary', 1),
  ('zoom', 'en', 'Zoom', 'zoom', 'primary', 1),
  ('discord', 'en', 'Discord', 'discord', 'primary', 1),
  ('reddit', 'en', 'Reddit', 'reddit', 'primary', 1),
  ('palantir', 'en', 'Palantir', 'palantir', 'primary', 1),
  ('ibm', 'en', 'IBM', 'ibm', 'primary', 1),
  ('oracle', 'en', 'Oracle', 'oracle', 'primary', 1),
  ('intel', 'en', 'Intel', 'intel', 'primary', 1),
  ('amd', 'en', 'AMD', 'amd', 'primary', 1);

INSERT INTO company_logo (
  company_id,
  asset_url,
  mime_type,
  checksum,
  source_url,
  source_repository,
  source_version,
  license_type,
  license_url,
  guidelines_url,
  reviewed_at,
  next_review_at
) VALUES
  (
    'figma',
    'https://api.working.cv/company-logos/figma.svg?v=9798b710e015',
    'image/svg+xml',
    '9798b710e015c7f3fa6101779e323568d6a5a022651d427021262ce850467b07',
    'https://static.figma.com/uploads/4fbf4d754dbbc027ba1530205f8747cd97d532e5',
    'https://www.figma.com/using-the-figma-brand/',
    '2024-09-12T18:31:19Z',
    'Figma Trademark Guidelines',
    'https://www.figma.com/using-the-figma-brand/',
    'https://www.figma.com/using-the-figma-brand/',
    1786546800,
    1802444400
  ),
  (
    'atlassian',
    'https://api.working.cv/company-logos/atlassian.svg?v=4bde9a5f2253',
    'image/svg+xml',
    '4bde9a5f2253655b939847e8df0434bb718bd979922e2f13008a4ffe750c361d',
    'https://atlassian.design/assets/1878c3d114ae/logos/atlassian_logo.zip',
    'https://atlassian.design/foundations/logos',
    '2026-08-12T03:12:07Z',
    'Atlassian Design logo usage guidance',
    'https://atlassian.design/foundations/logos',
    'https://atlassian.design/foundations/logos',
    1786546800,
    1802444400
  );
