import json, re, datetime as dt
from dateutil.relativedelta import relativedelta
T = open('/tmp/baaja/norm.txt').read()
E = dt.date(2026, 12, 3)
def off(s):
    n, u = s.split()
    n = int(n)
    if u == 'd': return E + dt.timedelta(days=n)
    if u == 'm': return E + relativedelta(months=n)
    if u == 'y': return E + relativedelta(years=n)
def q(s):
    assert s in T, s[:90]
    return s
ENACT = "after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026"
D = []
def dl(when, title, authority, section, quote):
    date = off(when) if ' ' in when and when[0].isdigit() and len(when) < 8 else dt.date.fromisoformat(when)
    D.append({"date": date.isoformat(), "title": title, "authority": authority, "section": section, "quote": q(quote)})

# ---- Division A ----
dl("30 d", "Report each agency's categorical exclusions to CEQ", "Every federal agency", "Sec. 1108",
   "Not later than 30 days after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, each Federal agency shall submit to the Council a notification of all categorical exclusions of the agency")
dl("60 d", "Publish data standards for permitting records", "CEQ", "Sec. 1121",
   "Not later than 60 days after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, the Chairman, in consultation with the Chief Information Officers Council, the Office of Management and Budget, the Federal Permitting Improvement Steering Council, and each key permitting agency, shall develop, publish, and iteratively update data standards for the collection and curation of authorization data by Federal agencies")
dl("90 d", "Compare agency permitting systems with the data standards and file a plan", "Key permitting agencies", "Sec. 1121",
   "The head of each key permitting agency shall-- ``(A) not later than 90 days after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026-- ``(i) compare existing Federal agency systems for environmental reviews and authorizations under the authority of the agency with the data standards and minimum functional requirements and report findings from such comparison to the Chairman")
dl("120 d", "Publish guidance on implementing the data standards", "CEQ", "Sec. 1121",
   "Not later than 120 days after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, the Chairman shall publish guidance for how each Federal agency responsible for environmental reviews or authorizations shall implement the following")
dl("180 d", "Begin implementing the data standards", "Key permitting agencies", "Sec. 1121",
   "not later than 180 days after that date of enactment, begin implementing the data standards published and the minimum functional requirements")
dl("180 d", "Update agency NEPA rules and procedures to match the amended Act", "Every federal agency", "Sec. 1103",
   "Not later than 180 days after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, each agency of the Federal Government shall make any changes to the existing regulations, guidance documents, procedures, or policies of the agency that are necessary to implement the intent, purposes, and procedures set forth in this Act")
dl("1 y", "Pilot shared services for environmental reviews", "CEQ", "Sec. 1121",
   "Not later than 1 year after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, the Chairman shall oversee piloting of shared services for environmental reviews and authorizations, including the authorization portal under paragraph (2)(B).")
dl("2028-12-01", "Build the ePermit unified interagency data system", "CEQ", "Sec. 1121",
   "To the maximum extent practicable, not later than December 1, 2028, the Chairman shall develop and implement the ePermit unified interagency data system under paragraph (2).")
dl("270 d", "Propose a rule for States to take on Endangered Species Act consultations", "Interior", "Sec. 1304",
   "Not later than 270 days after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, the Secretary shall issue a proposed rule to establish a program that would comply with the requirements of this section")
dl("1 y", "Establish the Coastal State Fund", "National Fish and Wildlife Foundation", "Sec. 1308",
   "Not later than 1 year after the date of enactment of this Act, subject to the availability of appropriations, the Foundation shall establish and carry out a program, to be known as the ``National Fish and Wildlife Foundation Coastal State Fund'', to award grants to coastal States")
dl("180 d", "Issue or revise uranium enrichment licensing rules", "NRC", "Sec. 1502",
   "Not later than 180 days after the date of enactment of this Act, the Commission shall issue or revise regulations to carry out this section and the amendments made by this section.")
dl("270 d", "Propose revised rules on wildfire and prescribed-fire air quality data", "EPA", "Sec. 1601",
   "Not later than 270 days after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, the Administrator, after consultation with Federal land managers, State air pollution control agencies, State foresters, State fish and wildlife agencies, and Indian tribes, shall publish in the Federal Register any necessary revisions")
dl("1 y", "Issue guidance on permitting projects on brownfield sites", "EPA", "Sec. 1602",
   "Not later than 1 year after the date of enactment of this Act, the Administrator shall develop guidance to assist Federal agencies in more efficiently issuing Federal authorizations, and conducting environmental reviews for such authorizations, with respect to projects relating to brownfield sites.")
dl("2 y", "Review or audit brownfields grants and loans", "EPA Inspector General", "Sec. 1602",
   "Not later than 2 years after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, and every 2 years thereafter, the Inspector General of the Environmental Protection Agency shall conduct reviews or audits of the use of")
dl("2 y", "Report to Congress on the brownfields program", "EPA Inspector General", "Sec. 1602",
   "in subparagraph (D), by striking ``September 30, 2022'' and inserting ``2 years after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, and every 2 years thereafter''")
dl("2 y", "Report on a brownfields loan program", "EPA", "Sec. 1602",
   "Not later than 2 years after the date of enactment of this Act, the Administrator shall submit to the Committee on Energy and Commerce of the House of Representatives and the Committee on Environment and Public Works of the Senate a report")
dl("2028-09-30", "Review brownfields revolving loan funds", "GAO", "Sec. 1602",
   "Not later than September 30, 2028, the Comptroller General of the United States shall submit to Congress a report containing a review of revolving loan funds")
dl("2030-09-30", "Report on brownfields funding for covered entities and applicants", "EPA", "Sec. 1602",
   "Not later than September 30, 2030, the Administrator shall submit to Congress a report on")
dl("2032-09-30", "Update the brownfields funding report", "EPA", "Sec. 1602",
   "Not later than September 30, 2032, the Administrator shall submit to Congress an update to the report submitted under subparagraph (A).")

# ---- Division B, Title I ----
dl("18 m", "Issue rules to carry out transmission permitting coordination", "Lead agency (FERC, Interior or DOE)", "Sec. 2101",
   "in subparagraph (A), by striking ``18 months after the date of enactment of this section'' and inserting ``18 months after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026''")
dl("18 m", "Sign a memorandum of understanding on coordinated transmission permitting", "Lead agency and permitting agencies", "Sec. 2101",
   "in subparagraph (B)(i), by striking ``1 year after the date of enactment of this section'' and inserting ``18 months after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026''")
dl("1 y", "Study transmission capacity constraints and congestion", "DOE", "Sec. 2103",
   "Not later than 1 year after the date of enactment of this section and every 3 years thereafter, the Secretary of Energy (referred to in this section as the `Secretary'), in consultation with affected States and Indian Tribes, shall conduct a study of electric transmission capacity constraints and congestion.")
dl("180 d", "Issue a rule on regional and interregional transmission planning", "FERC", "Sec. 2103",
   "Not later than 180 days after the date of enactment of this section, the Commission shall, consistent with the requirements of this section, by rule")
dl("2 y", "Submit regional transmission planning processes", "Transmission planning regions", "Sec. 2103",
   "submitted to the Commission not later than 2 years after the date of enactment of this section")
dl("1 y", "Set procedures for State commissions to refer local transmission planning", "FERC", "Sec. 2104",
   "Not later than 1 year after the date of enactment of this section, the Commission shall, by rule, establish procedures by which 1 or more State commissions may refer a public utility over which those State commissions have jurisdiction to the Commission for an investigation")
dl("18 m", "Issue a rule for consolidated interconnection and regional transmission planning", "FERC", "Sec. 2106",
   "Not later than 18 months after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, the Federal Energy Regulatory Commission (referred to in this section as the `Commission') shall issue a rule")
dl("2 y", "File consolidated planning processes with FERC", "Transmission Organizations", "Sec. 2106",
   "filed with the Commission not later than 2 years after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026")
dl("90 d", "Revise the 1994 transmission pricing policy and propose a rule", "FERC", "Sec. 2107",
   "Not later than 90 days after the date of enactment of this Act, the Commission shall-- (i) revise the 1994 transmission pricing policy statement")
dl("180 d", "File market rules for behind-the-meter energy systems", "Transmission Organizations", "Sec. 2108",
   "Not later than 180 days after the date of enactment of this section, each Transmission Organization that administers a wholesale market subject to the jurisdiction of the Commission shall file with the Commission proposed rates, terms, and conditions of service that comply with the requirements of this section.")
dl("180 d", "File settlement and metering rules that prevent double compensation", "Transmission Organizations", "Sec. 2108",
   "Not later than 180 days after the date of enactment of this section, each Transmission Organization shall file with the Commission under section 205 revisions to its tariff establishing settlement, metering, and telemetry protocols")
dl("180 d", "Run a program on streamlined permitting for distributed energy systems", "DOE", "Sec. 2108",
   "Not later than 180 days after the date of enactment of this Act, the Secretary, in consultation with trade associations and other entities representing distributed energy system installers")
dl("1 y", "Issue an order or rule on grid-enhancing technologies", "FERC", "Sec. 2109",
   "Not later than 1 year after the date of enactment of this section, the Commission shall issue an order or rule to implement this section.")
dl("1 y", "Start a rulemaking on computing tools in interconnection queues", "FERC", "Sec. 2110",
   "Not later than 1 year after the date of enactment of this Act, the Federal Energy Regulatory Commission shall initiate a rulemaking")
dl("1 y", "Issue a rule or order on grid data access", "FERC", "Sec. 2111",
   "The Commission shall issue at least 1 rule or order described in paragraph (1) not later than 1 year after the date of enactment of this section.")
dl("1 y", "Publish a reference specification for automated grid studies", "FERC and DOE", "Sec. 2111",
   "Not later than 1 year after the date of enactment of this Act, the Federal Energy Regulatory Commission and the Secretary of Energy")
dl("1 y", "Develop initial compensation plans for power marketing administrations", "Power marketing administrations", "Sec. 2112",
   "Not later than 1 year after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, each Administrator shall, in consultation with the Director of the Office of Personnel Management")
dl("2027-01-01", "Revise Form EIA-861 to report computational load sites separately", "EIA", "Sec. 2114",
   "Not later than 90 days before the first April 1 after the date of enactment of this Act, the Administrator of the Energy Information Administration shall revise Form 861 (or any successor form) of the Energy Information Administration to separately include information from computational load sites.")
dl("180 d", "Establish the Data Center Community Assistance Program", "DOE", "Sec. 2117",
   "Not later than 180 days after the date of enactment of this Act, the Secretary shall establish a program, to be known as the ``Data Center Community Assistance Program''")
dl("180 d", "Publish the Data Center Community Toolkit", "DOE", "Sec. 2117",
   "Not later than 180 days after the date of enactment of this Act, the Secretary shall develop a Data Center Community Toolkit")

# ---- Division B, Title II ----
dl("180 d", "Adopt categorical exclusions for low-disturbance renewable energy work", "Interior and Agriculture", "Sec. 2213",
   "Not later than 180 days after the date of enactment of this Act, to facilitate timely permitting of eligible projects, the Secretary of the Interior and the Secretary of Agriculture shall each develop or adopt 1 or more categorical exclusions")
dl("2 y", "Issue renewable energy project review standards", "BLM", "Sec. 2213",
   "Not later than 2 years after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, for the purpose of encouraging standardized reviews and facilitating the permitting of eligible projects, the National Renewable Energy Coordination Office of the Bureau of Land Management shall promulgate renewable energy project review standards")
dl("180 d", "Adopt categorical exclusions for electric grid projects", "Interior and Agriculture", "Sec. 2214",
   "Not later than 180 days after the date of enactment of this Act, to facilitate timely permitting, the Secretary of the Interior and the Secretary of Agriculture shall each develop or adopt 1 or more categorical exclusions")
dl("1 y", "Develop a categorical exclusion for geothermal test projects", "Interior or Agriculture", "Sec. 2221",
   "Not later than 1 year after the date of enactment of this section, the Secretary concerned shall develop a categorical exclusion for geothermal observation test projects.")
dl("60 d", "Appoint a Geothermal Ombudsman", "Interior", "Sec. 2224",
   "Not later than 60 days after the date of enactment of this Act, the Secretary of the Interior shall appoint from within the Bureau an individual to serve as Geothermal Ombudsman.")
dl("60 d", "Establish the Geothermal Permitting Task Force", "Interior", "Sec. 2224",
   "Not later than 60 days after the date of enactment of this Act, the Secretary of the Interior shall establish within the Bureau a task force, to be known as the ``Geothermal Permitting Task Force''.")
dl("5 y", "Report on geothermal cost recovery", "Interior", "Sec. 2227",
   "Not later than 5 years after the date of enactment of this Act, the Secretary of the Interior, in consultation with representatives of the geothermal industry and other stakeholders, shall submit")
dl("1 y", "Identify standard procedures for geothermal leasing and permitting", "Interior", "Sec. 2228",
   "Not later than 1 year after the date of enactment of this Act, the Secretary of the Interior, in consultation with other relevant Federal agencies, shall identify standard procedures and guidelines for efficient and environmentally responsible geothermal leasing and permitting")
dl("270 d", "Report on market barriers to hydropower", "FERC", "Sec. 2231",
   "Not later than 270 days after the date of enactment of this Act, the Commission, in consultation with the Secretary of Energy, shall submit to the Committee on Energy and Natural Resources of the Senate and the Committee on Energy and Commerce of the House of Representatives a report")
dl("90 d", "Propose a rule on hydropower maintenance and alterations", "FERC", "Sec. 2233",
   "Not later than 90 days after the date of enactment of this Act, the Federal Energy Regulatory Commission shall issue a notice of proposed rulemaking")
dl("180 d", "Issue rules for micro hydrokinetic energy projects", "FERC", "Sec. 2234",
   "Not later than 180 days after the date of enactment of this section, the Commission shall promulgate regulations to implement this section")
dl("1 y", "Develop and implement a FERC staff compensation plan", "FERC", "Sec. 2241",
   "Not later than 1 year after the date of enactment of the Bipartisan American Affordability and Jobs Act of 2026, the Chairman shall develop and implement the initial compensation plan under subparagraph (A).")
dl("2 y", "Identify preferred offshore transmission routes", "Interior and DOE", "Sec. 2252",
   "Not later than 2 years after the date of enactment of this Act, the Secretary and the Secretary of Energy")
dl("2 y", "Issue a final rule on offshore transmission authorizations", "Interior", "Sec. 2252",
   "Not later than 2 years after the date of enactment of this Act, the Secretary, in coordination with other relevant Federal agencies, shall issue, pursuant to section 5 of the Outer Continental Shelf Lands Act (43 U.S.C. 1334), a final rule relating to Federal authorizations for offshore transmission facilities.")
json.dump(D, open('/tmp/baaja/deadlines.json','w'), indent=1)
print(len(D))
from collections import Counter
print(Counter(d['date'] for d in D))
