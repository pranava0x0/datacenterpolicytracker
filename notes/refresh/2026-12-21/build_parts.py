import json,re
T=open('/tmp/baaja/norm.txt').read()
RAW=open('/mnt/project-files/specs/BILLS-119hr2347enr.txt').read()
TOC=re.sub(r'\s+',' ',RAW[RAW.find('Sec. 1. Short title'):RAW.find('Sec. 3001.')+400])
def q(s):
    assert s in T or s in TOC, s[:80]; return s
# sections from TOC
secs=dict(re.findall(r'Sec\. (\d{4})\. (.+?)(?= Sec\. \d{4}\.| (?:DIVISION|TITLE|Subtitle) [A-Z]|$)',TOC))
def S(a,b): return [{"number":k,"heading":secs[k].strip().replace('rights-of- way','rights-of-way')} for k in sorted(secs) if a<=int(k)<=b]
P=[]
def part(div,title,heading,section,quote,a,b):
    P.append({"division":div,"title":title,"heading":heading,"section":section,"quote":q(quote),"sections":S(a,b)})
part("A","Title I","National Environmental Policy Act of 1969","Sec. 1101",
 "This Act prescribes a procedure by which Federal agencies shall consider and inform the public about the reasonably foreseeable environmental effects of major Federal actions on the human environment of the United States",1101,1134)
part("A","Title II","Clean Water Act","Sec. 1202",
 "If a certifying authority grants a certification application or if a certifying authority waives the certification requirement for a certification application, the agency with jurisdiction over the Federal license or permit for which the certification application was made shall consider water quality requirements satisfied",1201,1205)
part("A","Title III","Endangered Species Act of 1973","Sec. 1304",
 "the Secretary shall carry out a program under which the Secretary may assign the consultation responsibilities of the Secretary described in paragraph (4)(A) to States.",1301,1309)
part("A","Title IV","Project certainty","Sec. 1401",
 "a Federal department or agency shall not take any new action that would revoke, rescind, withdraw, terminate, suspend, vacate, remand, reopen, materially amend, or materially alter a Federal authorization or permit in effect on or after November 6, 2026",1401,1403)
part("A","Title V","Nuclear energy licensing","Sec. 1501",
 "The Commission may, in the absence of a request for a hearing by any person whose interest may be affected, issue a construction permit, an operating license, a combined construction permit and operating license",1501,1504)
part("A","Title VI","Other environmental matters","Sec. 1602",
 "the Administrator shall develop guidance to assist Federal agencies in more efficiently issuing Federal authorizations, and conducting environmental reviews for such authorizations, with respect to projects relating to brownfield sites.",1601,1602)
part("B","Title I","Electric transmission","Sec. 2103",
 "require each transmission planning region to establish a process for planning for regional transmission facilities in accordance with this section",2101,2118)
part("B","Title II, Subtitle A","Accelerating claims","Sec. 2201",
 "a civil action arising under Federal law seeking judicial review of a final agency action granting or denying an authorization shall be barred unless the civil action is filed by the date that is 150 days after the date on which the grant or denial of the authorization is required to be made public",2201,2201)
part("B","Title II, Subtitle B","Federal onshore energy leasing and permitting","Sec. 2211",
 "the Secretary of the Interior shall not require a permit to drill for an oil and gas lease under the Mineral Leasing Act (30 U.S.C. 181 et seq.) for an action occurring within an oil and gas drilling or spacing unit",2211,2215)
part("B","Title II, Subtitle C","Geothermal leasing and permitting","Sec. 2223",
 "If a lease sale under paragraph (1) for a year is cancelled or delayed, the Secretary shall conduct a replacement sale during the same year.",2221,2229)
part("B","Title II, Subtitle D","Hydropower","Sec. 2231",
 "describing any market barriers to the development and proper compensation of conventional, storage, conduit, and emerging hydropower technologies",2231,2234)
part("B","Title II, Subtitle E","Hiring and retention","Sec. 2241",
 "shall develop, implement, and, as appropriate, update based on the results of an annual review under paragraph (4), a compensation plan that specifies and fixes the compensation",2241,2242)
part("B","Title II, Subtitle F","Offshore energy","Sec. 2251",
 "may grant rights-of-way on the outer Continental Shelf within units of the National Marine Sanctuary System for the transmission of electricity.",2251,2252)
part("B","Title II, Subtitle G","Department of Energy Nuclear Transparency Act","Sec. 2261",
 "Not later than 72 hours after altering a directive or safety standard relating to covered DOE nuclear facilities, the Secretary of Energy shall post, on a publicly accessible website of the Department of Energy, an announcement regarding such alteration.",2261,2261)
part("B","Title III","Historic preservation","Sec. 2301",
 "A State program shall not be considered consistent with this division under paragraph (1) if the applicable State Historic Preservation Officer does not regularly comply with timelines for consultation, complete consultation expeditiously, or meet required metrics under this division.",2301,2302)
part("C","","Survivor Justice Tax Prevention Act","Sec. 3001",
 "any sexual act (as defined in paragraph (2) of section 2246 of title 18, United States Code, as in effect on the date of the enactment of this subparagraph) or sexual contact",3001,3001)
print(len(P), sum(len(p['sections']) for p in P))
for p in P: assert p['sections'], p
json.dump(P,open('/tmp/baaja/parts.json','w'),indent=1)

U=[]
def duty(who,title,section,quote): U.append({"who":who,"title":title,"section":section,"quote":q(quote)})
duty("Plaintiffs","Bar NEPA lawsuits filed more than 150 days after the decision","Sec. 1110",
 "a claim shall be barred unless the claim-- ``(1) is filed not later than 150 days after the date on which")
duty("EPA and States","Extend Clean Water Act discharge permits from five years to ten","Sec. 1203",
 "Section 402(b)(1)(B) of the Federal Water Pollution Control Act (33 U.S.C. 1342(b)(1)(B)) is amended by striking ``five years'' and inserting ``10 years''.")
duty("State certifying authorities","Treat a water quality certification application as complete from December 31, 2027, unless the State has set its own rules","Sec. 1202",
 "Beginning on or after December 31, 2027, if a certifying authority fails to promulgate regulations under subclause (I), a certification application to that certifying authority shall be considered complete")
duty("Plaintiffs","Bar lawsuits against State Section 404 permit programs after 150 days","Sec. 1205",
 "shall be filed not later than the date that is 150 days after the date on which the approval was issued")
duty("Interior and Commerce","Shorten Endangered Species Act consultations from 90 days to 60","Sec. 1302",
 "in subparagraph (A), by striking ``90-day'' and inserting ``60-day''")
duty("Federal agencies","Do not revoke or reopen permits already granted, except in listed cases","Sec. 1401",
 "a Federal department or agency shall not take any new action that would revoke, rescind, withdraw, terminate, suspend, vacate, remand, reopen, materially amend, or materially alter a Federal authorization or permit in effect on or after November 6, 2026")
duty("FERC","No federal right of first refusal for regionally planned transmission","Sec. 2105",
 "a Federal right of first refusal is prohibited with respect to a transmission facility selected in a regional or interregional transmission plan for the purposes of cost allocation.")
duty("Electric utilities","Require financial assurances before building to serve a data center","Sec. 2107, FPA sec. 229(b)(4)",
 "Before constructing, or making an upgrade to, a generation, transmission, or distribution facility necessary to serve a computational load site, an electric utility shall require the computational load owner or computational load operator to provide reasonable financial assurances or contributions sufficient to cover the expected cost of, or upgrade to, the computational load site")
duty("Utilities and States","Keep a data center's incremental cost out of other customers' rates","Sec. 2107, FPA sec. 229(b)(1)",
 "No portion of the retail incremental cost may be allocated to, or recovered in the rates of, any customer other than a computational load owner or a computational load operator.")
duty("FERC","Issue the final transmission pricing rule a year after the proposal","Sec. 2107(a)(3)(B)",
 "Not later than 1 year after the date on which the notice of proposed rulemaking described in subparagraph (A)(ii) is issued, the Commission shall issue a final rule")
duty("Transmission Organizations","Open wholesale markets to behind-the-meter energy aggregations from June 3, 2028","Sec. 2108, FPA sec. 230(b)",
 "Effective on the date that is 18 months after the date of enactment of this section, it shall not be just and reasonable within the meaning of sections 205 and 206 for any Transmission Organization to maintain rates, terms, or conditions of service that")
duty("Plaintiffs","Bar lawsuits over energy and mineral authorizations after 150 days","Sec. 2201",
 "a civil action arising under Federal law seeking judicial review of a final agency action granting or denying an authorization shall be barred unless the civil action is filed by the date that is 150 days after the date on which the grant or denial of the authorization is required to be made public")
duty("Interior","Answer a geothermal drilling permit application within 30 days","Sec. 2223",
 "Not later than 30 days after the date on which the Secretary receives an application for any geothermal drilling permit, the Secretary shall")
duty("DOE","Announce changes to nuclear facility directives within 72 hours","Sec. 2261",
 "Not later than 72 hours after altering a directive or safety standard relating to covered DOE nuclear facilities, the Secretary of Energy shall post, on a publicly accessible website of the Department of Energy, an announcement regarding such alteration.")
json.dump(U,open('/tmp/baaja/duties.json','w'),indent=1)
print(len(U))
