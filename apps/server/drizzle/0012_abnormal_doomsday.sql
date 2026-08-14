ALTER TABLE `company` ADD `search_priority` integer DEFAULT 0 NOT NULL CHECK (`search_priority` BETWEEN 0 AND 1000);--> statement-breakpoint
ALTER TABLE `school` ADD `search_priority` integer DEFAULT 0 NOT NULL CHECK (`search_priority` BETWEEN 0 AND 1000);--> statement-breakpoint

UPDATE `company`
SET `search_priority` = CASE `id`
  WHEN 'samsung-electronics' THEN 100
  WHEN 'naver' THEN 95
  WHEN 'kakao' THEN 94
  WHEN 'coupang' THEN 93
  WHEN 'sk-hynix' THEN 92
  WHEN 'hyundai-motor' THEN 91
  WHEN 'lg-electronics' THEN 90
  WHEN 'woowa-brothers' THEN 89
  WHEN 'viva-republica' THEN 88
  WHEN 'daangn' THEN 87
  ELSE 0
END;--> statement-breakpoint

INSERT INTO `company` (`id`, `home_country_code`, `website_url`, `normalized_domain`, `search_priority`, `status`, `source_type`, `source_reference`) VALUES
('netmarble', 'KR', 'https://company.netmarble.com/', 'company.netmarble.com', 78, 'active', 'official-site', 'https://company.netmarble.com/'),
('pearl-abyss', 'KR', 'https://www.pearlabyss.com/', 'pearlabyss.com', 76, 'active', 'official-site', 'https://www.pearlabyss.com/'),
('hyundai-autoever', 'KR', 'https://www.hyundai-autoever.com/', 'hyundai-autoever.com', 80, 'active', 'official-site', 'https://www.hyundai-autoever.com/'),
('smilegate', 'KR', 'https://www.smilegate.com/', 'smilegate.com', 77, 'active', 'official-site', 'https://www.smilegate.com/'),
('lunit', 'KR', 'https://www.lunit.io/', 'lunit.io', 72, 'active', 'official-site', 'https://www.lunit.io/'),
('ridi', 'KR', 'https://ridicorp.com/', 'ridicorp.com', 73, 'active', 'official-site', 'https://ridicorp.com/'),
('cj-enm', 'KR', 'https://www.cjenm.com/', 'cjenm.com', 74, 'active', 'official-site', 'https://www.cjenm.com/'),
('kb-financial-group', 'KR', 'https://www.kbfg.com/', 'kbfg.com', 75, 'active', 'official-site', 'https://www.kbfg.com/'),
('lg-uplus', 'KR', 'https://www.lguplus.com/about/ko', 'lguplus.com', 79, 'active', 'official-site', 'https://www.lguplus.com/about/ko'),
('mercari', 'JP', 'https://about.mercari.com/en/', 'about.mercari.com', 72, 'active', 'official-site', 'https://about.mercari.com/en/'),
('ntt-data-group', 'JP', 'https://www.nttdata.com/global/en/', 'nttdata.com', 74, 'active', 'official-site', 'https://www.nttdata.com/global/en/'),
('huawei', 'CN', 'https://www.huawei.com/en/', 'huawei.com', 78, 'active', 'official-site', 'https://www.huawei.com/en/'),
('jd-com', 'CN', 'https://corporate.jd.com/home', 'corporate.jd.com', 76, 'active', 'official-site', 'https://corporate.jd.com/home');--> statement-breakpoint

INSERT INTO `company_name` (`company_id`, `locale`, `name`, `normalized_name`, `kind`, `is_primary`) VALUES
('netmarble', 'en', 'Netmarble', 'netmarble', 'primary', 1),
('netmarble', 'ko', '넷마블', '넷마블', 'primary', 1),
('pearl-abyss', 'en', 'Pearl Abyss', 'pearl abyss', 'primary', 1),
('pearl-abyss', 'ko', '펄어비스', '펄어비스', 'primary', 1),
('hyundai-autoever', 'en', 'Hyundai AutoEver', 'hyundai autoever', 'primary', 1),
('hyundai-autoever', 'ko', '현대오토에버', '현대오토에버', 'primary', 1),
('smilegate', 'en', 'Smilegate', 'smilegate', 'primary', 1),
('smilegate', 'ko', '스마일게이트', '스마일게이트', 'primary', 1),
('lunit', 'en', 'Lunit', 'lunit', 'primary', 1),
('lunit', 'ko', '루닛', '루닛', 'primary', 1),
('ridi', 'en', 'RIDI', 'ridi', 'primary', 1),
('ridi', 'ko', '리디', '리디', 'primary', 1),
('cj-enm', 'en', 'CJ ENM', 'cj enm', 'primary', 1),
('cj-enm', 'ko', 'CJ ENM', 'cj enm', 'primary', 1),
('cj-enm', 'ko', '씨제이이엔엠', '씨제이이엔엠', 'alias', 0),
('kb-financial-group', 'en', 'KB Financial Group', 'kb financial group', 'primary', 1),
('kb-financial-group', 'ko', 'KB금융그룹', 'kb금융그룹', 'primary', 1),
('lg-uplus', 'en', 'LG Uplus', 'lg uplus', 'primary', 1),
('lg-uplus', 'en', 'LG U+', 'lg u+', 'alias', 0),
('lg-uplus', 'ko', 'LG유플러스', 'lg유플러스', 'primary', 1),
('lg-uplus', 'ko', '엘지유플러스', '엘지유플러스', 'alias', 0),
('mercari', 'en', 'Mercari', 'mercari', 'primary', 1),
('mercari', 'ja', 'メルカリ', 'メルカリ', 'primary', 1),
('ntt-data-group', 'en', 'NTT DATA Group', 'ntt data group', 'primary', 1),
('ntt-data-group', 'ja', 'NTTデータグループ', 'nttデータグループ', 'primary', 1),
('huawei', 'en', 'Huawei', 'huawei', 'primary', 1),
('huawei', 'zh-Hans', '华为', '华为', 'primary', 1),
('huawei', 'zh-Hant', '華為', '華為', 'primary', 1),
('jd-com', 'en', 'JD.com', 'jd.com', 'primary', 1),
('jd-com', 'zh-Hans', '京东', '京东', 'primary', 1),
('jd-com', 'zh-Hant', '京東', '京東', 'primary', 1);--> statement-breakpoint

UPDATE `school`
SET `search_priority` = CASE `id`
  WHEN 'seoul-national-university' THEN 100
  WHEN 'kaist' THEN 98
  WHEN 'yonsei-university' THEN 96
  WHEN 'korea-university' THEN 95
  WHEN 'postech' THEN 94
  WHEN 'sungkyunkwan-university' THEN 92
  WHEN 'hanyang-university' THEN 91
  ELSE 0
END;--> statement-breakpoint

INSERT INTO `school` (`id`, `home_country_code`, `website_url`, `normalized_domain`, `school_type`, `search_priority`, `status`, `source_type`, `source_reference`) VALUES
('korea-polytechnics', 'KR', 'https://www.kopo.ac.kr/', 'kopo.ac.kr', 'vocational', 85, 'active', 'official-site', 'https://www.kopo.ac.kr/'),
('ssafy', 'KR', 'https://www.ssafy.com/', 'ssafy.com', 'other', 84, 'active', 'official-site', 'https://www.ssafy.com/'),
('boostcamp', 'KR', 'https://boostcamp.connect.or.kr/', 'boostcamp.connect.or.kr', 'other', 82, 'active', 'official-site', 'https://boostcamp.connect.or.kr/'),
('woowacourse', 'KR', 'https://www.woowacourse.io/', 'woowacourse.io', 'other', 83, 'active', 'official-site', 'https://www.woowacourse.io/'),
('42-seoul', 'KR', 'https://www.42seoul.kr/', '42seoul.kr', 'other', 81, 'active', 'official-site', 'https://www.42seoul.kr/'),
('likelion', 'KR', 'https://likelion.net/', 'likelion.net', 'other', 78, 'active', 'official-site', 'https://likelion.net/'),
('fast-campus', 'KR', 'https://fastcampus.co.kr/', 'fastcampus.co.kr', 'other', 76, 'active', 'official-site', 'https://fastcampus.co.kr/'),
('korea-digital-media-high-school', 'KR', 'https://dimigo-h.goeas.kr/dimigo-h/', 'dimigo-h.goeas.kr', 'high-school', 75, 'active', 'official-site', 'https://dimigo-h.goeas.kr/dimigo-h/'),
('daedeok-software-meister-high-school', 'KR', 'https://dsmhs.djsch.kr/', 'dsmhs.djsch.kr', 'high-school', 74, 'active', 'official-site', 'https://dsmhs.djsch.kr/');--> statement-breakpoint

INSERT INTO `school_name` (`school_id`, `locale`, `name`, `normalized_name`, `kind`, `is_primary`) VALUES
('korea-polytechnics', 'en', 'Korea Polytechnics', 'korea polytechnics', 'primary', 1),
('korea-polytechnics', 'ko', '한국폴리텍대학', '한국폴리텍대학', 'primary', 1),
('korea-polytechnics', 'ko', '폴리텍', '폴리텍', 'alias', 0),
('ssafy', 'en', 'Samsung Software and AI Academy For Youth', 'samsung software and ai academy for youth', 'primary', 1),
('ssafy', 'en', 'SSAFY', 'ssafy', 'alias', 0),
('ssafy', 'ko', '삼성청년SW·AI아카데미', '삼성청년sw·ai아카데미', 'primary', 1),
('ssafy', 'ko', '싸피', '싸피', 'alias', 0),
('boostcamp', 'en', 'boostcamp', 'boostcamp', 'primary', 1),
('boostcamp', 'ko', '부스트캠프', '부스트캠프', 'primary', 1),
('woowacourse', 'en', 'Woowa Course', 'woowa course', 'primary', 1),
('woowacourse', 'ko', '우아한테크코스', '우아한테크코스', 'primary', 1),
('woowacourse', 'ko', '우테코', '우테코', 'alias', 0),
('42-seoul', 'en', '42 Seoul', '42 seoul', 'primary', 1),
('42-seoul', 'ko', '42 서울', '42 서울', 'primary', 1),
('likelion', 'en', 'LIKELION', 'likelion', 'primary', 1),
('likelion', 'ko', '멋쟁이사자처럼', '멋쟁이사자처럼', 'primary', 1),
('likelion', 'ko', '멋사', '멋사', 'alias', 0),
('fast-campus', 'en', 'Fast Campus', 'fast campus', 'primary', 1),
('fast-campus', 'ko', '패스트캠퍼스', '패스트캠퍼스', 'primary', 1),
('korea-digital-media-high-school', 'en', 'Korea Digital Media High School', 'korea digital media high school', 'primary', 1),
('korea-digital-media-high-school', 'ko', '한국디지털미디어고등학교', '한국디지털미디어고등학교', 'primary', 1),
('korea-digital-media-high-school', 'ko', '디미고', '디미고', 'alias', 0),
('daedeok-software-meister-high-school', 'en', 'Daedeok Software Meister High School', 'daedeok software meister high school', 'primary', 1),
('daedeok-software-meister-high-school', 'ko', '대덕소프트웨어마이스터고등학교', '대덕소프트웨어마이스터고등학교', 'primary', 1),
('daedeok-software-meister-high-school', 'ko', '대덕소마고', '대덕소마고', 'alias', 0);--> statement-breakpoint
