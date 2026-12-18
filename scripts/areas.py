# Region order and membership. Codes refer to the GeoNames country field.
AREAS = [
 ("United States & Canada","US CA PM",65,170),
 ("Mexico, Central America & Caribbean","MX GT HN BZ SV NI CR PA CU JM HT DO PR VI VG AI AG MS GP BL MF SX KN AW BQ CW KY BS TC BM MQ DM LC BB VC GD TT",60,128),
 ("South America","CO VE GY SR GF BR PE EC BO PY AR UY CL FK GS",65,165),
 ("Northern Europe","IS DK FO NO SJ SE FI AX EE LV LT IE GB IM JE GG GL",48,105),
 ("Western & Central Europe","DE CH AT LI FR BE LU NL PL CZ SK HU MC",68,173),
 ("Southern Europe","ES PT GI IT AD SM VA MT GR AL MK ME BA HR SI RS XK",59,136),
 ("Eastern Europe","RU UA BY MD RO BG",52,120),
 ("Northern Africa","MA DZ TN LY EG EH SD",43,100),
 ("Western & Central Africa","MR ML NE TD NG BJ TG GH CI LR SL GN GW SN GM CV CM CF GA GQ ST CG CD BF SH",57,133),
 ("Eastern & Southern Africa","AO ZA LS SZ NA BW ZW ZM MZ MW TZ MG RE MU YT KM SC KE UG SS SO DJ ET ER BI RW TF BV",60,145),
 ("Middle East & Central Asia","TR CY GE AM AZ SY LB IL PS JO IQ IR KW SA BH QA AE OM YE TM KZ UZ KG TJ",68,175),
 ("South Asia","AF PK IN NP BT BD LK MV IO",61,159),
 ("East Asia","CN TW HK MO JP MN KP KR",71,190),
 ("Southeast Asia","VN KH LA TH MM MY ID SG PH TL BN",58,143),
 ("Oceania","AU NZ PG SB VU NC FJ AS WS TO TV TK NR MH FM PW KI MP GU NU PF PN WF CK UM CX CC HM NF AQ",45,100)
]
# Natural Earth non-ISO units mapped for game purposes. No claim to sovereignty.
GROUPS = {
 "CY":"ESB WSB CYN CNM", "PS":"GAZ WEB", "SO":"SOP SOX SOL", "SY":"SYU",
 "GF":"GUF", "KR":"KNX", "KP":"KNZ", "BE":"BFR BWR BCR", "GE":"GEG GEA",
 "XK":"KOS", "GB":"NIR WLS ENG SCT", "IQ":"IRK IRR", "NL":"NLX", "RS":"SRV SRS",
 "BA":"BHF BIS BHB","CU":"USG", "BR":"BRI", "PT":"PRX PMD PAZ", "PG":"PNX PNB",
 "IN":"KAS", "KZ":"KAB","CL":"SPI", "EG":"BRT", "TW":"TWN", "MQ":"MTQ", "GP":"GLP",
 "UM":"JQI DQI FQI HQI WQI MQI LQI KQI BQI", "AG":"ACA ACB", "RE":"REU", "YT":"MYT",
 "TZ":"TZZ", "SJ":"NJM", "AU":"CSI ATC", "MX":"CLP","PH":"PGA SCR","VN":"PFA","CO":"BJN SER"
}
UNIT={unit:cc for cc,units in GROUPS.items() for unit in units.split()}
REGION={cc:i for i,(_,codes,*_) in enumerate(AREAS,1) for cc in codes.split()}
assert len(REGION)==sum(len(c.split()) for _,c,*_ in AREAS)==250
