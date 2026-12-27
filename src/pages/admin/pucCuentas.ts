export interface PucAccount {
  codigo: string;
  nombre: string;
  nivel: 'clase' | 'grupo' | 'cuenta' | 'subcuenta';
}

// Fuente base: PUC Decreto 2650/1993 (puc.com.co / PUC.pdf) + cuentas comunes complementarias.
export const PUC_CUENTAS: PucAccount[] = [
  {
    "codigo": "1",
    "nombre": "ACTIVO",
    "nivel": "clase"
  },
  {
    "codigo": "11",
    "nombre": "Disponible",
    "nivel": "grupo"
  },
  {
    "codigo": "1105",
    "nombre": "Caja*",
    "nivel": "cuenta"
  },
  {
    "codigo": "110505",
    "nombre": "CAJA GENERAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "110510",
    "nombre": "CAJAS MENORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "110515",
    "nombre": "MONEDA EXTRANJERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1110",
    "nombre": "Bancos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "111005",
    "nombre": "MONEDA NACIONAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "111010",
    "nombre": "MONEDA EXTRANJERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1115",
    "nombre": "Remesas en transito*",
    "nivel": "cuenta"
  },
  {
    "codigo": "111505",
    "nombre": "MONEDA NACIONAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "111510",
    "nombre": "MONEDA EXTRANJERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1120",
    "nombre": "Cuentas de ahorro*",
    "nivel": "cuenta"
  },
  {
    "codigo": "112005",
    "nombre": "BANCOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "112010",
    "nombre": "CORPORACIONES DE AHORRO Y VIVIENDA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "112015",
    "nombre": "ORGANISMOS COOPERATIVOS FINANCIEROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1125",
    "nombre": "Fondos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "112505",
    "nombre": "ROTATORIOS MONEDA NACIONAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "112510",
    "nombre": "ROTATORIOS MONEDA EXTRANJERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "112515",
    "nombre": "ESPECIALES MONEDA NACIONAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "112520",
    "nombre": "ESPECIALES MONEDA EXTRANJERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "112525",
    "nombre": "De amortización moneda nacional",
    "nivel": "subcuenta"
  },
  {
    "codigo": "112530",
    "nombre": "De amortización moneda extranjera",
    "nivel": "subcuenta"
  },
  {
    "codigo": "12",
    "nombre": "Inversiones",
    "nivel": "grupo"
  },
  {
    "codigo": "1205",
    "nombre": "Acciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "120505",
    "nombre": "AGRICULTURA, GANADERIA, CAZA Y SILVICULTURA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120510",
    "nombre": "PESCA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120515",
    "nombre": "EXPLOTACION DE MINAS Y CANTERAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120520",
    "nombre": "INDUSTRIA MANUFACTURERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120525",
    "nombre": "SUMINISTRO DE ELECTRICIDAD, GAS Y AGUA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120530",
    "nombre": "CONSTRUCCION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120535",
    "nombre": "COMERCIO AL POR MAYOR Y AL POR MENOR",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120540",
    "nombre": "HOTELES Y RESTAURANTES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120545",
    "nombre": "TRANSPORTE, ALMACENAMIENTO Y COMUNICACIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120550",
    "nombre": "ACTIVIDAD FINANCIERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120555",
    "nombre": "ACTIVIDADES INMOBILIARIAS, EMPRESARIALES Y DE",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120560",
    "nombre": "ENSE├æANZA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120565",
    "nombre": "SERVICIOS SOCIALES Y DE SALUD",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120570",
    "nombre": "OTRAS ACTIVIDADES DE SERVICIOS COMUNITARIOS,",
    "nivel": "subcuenta"
  },
  {
    "codigo": "120599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1210",
    "nombre": "Cuotas o partes de interes social*",
    "nivel": "cuenta"
  },
  {
    "codigo": "121005",
    "nombre": "AGRICULTURA, GANADERIA, CAZA Y SILVICULTURA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121010",
    "nombre": "PESCA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121015",
    "nombre": "EXPLOTACION DE MINAS Y CANTERAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121020",
    "nombre": "INDUSTRIA MANUFACTURERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121025",
    "nombre": "SUMINISTRO DE ELECTRICIDAD, GAS Y AGUA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121030",
    "nombre": "CONSTRUCCION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121035",
    "nombre": "COMERCIO AL POR MAYOR Y AL POR MENOR",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121040",
    "nombre": "HOTELES Y RESTAURANTES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121045",
    "nombre": "TRANSPORTE, ALMACENAMIENTO Y COMUNICACIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121050",
    "nombre": "ACTIVIDAD FINANCIERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121055",
    "nombre": "ACTIVIDADES INMOBILIARIAS, EMPRESARIALES Y DE",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121060",
    "nombre": "ENSE├æANZA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121065",
    "nombre": "SERVICIOS SOCIALES Y DE SALUD",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121070",
    "nombre": "OTRAS ACTIVIDADES DE SERVICIOS COMUNITARIOS,",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1215",
    "nombre": "Bonos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "121505",
    "nombre": "BONOS PUBLICOS MONEDA NACIONAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121510",
    "nombre": "BONOS PUBLICOS MONEDA EXTRANJERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121515",
    "nombre": "BONOS ORDINARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121520",
    "nombre": "BONOS CONVERTIBLES EN ACCIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "121595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1220",
    "nombre": "Cedulas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "122005",
    "nombre": "CEDULAS DE CAPITALIZACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122010",
    "nombre": "CEDULAS HIPOTECARIAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122015",
    "nombre": "CEDULAS DE INVERSION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122095",
    "nombre": "OTRAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1225",
    "nombre": "Certificados*",
    "nivel": "cuenta"
  },
  {
    "codigo": "122505",
    "nombre": "CERTIFICADOS DE DEPOSITO A TERMINO (C.D.T.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122510",
    "nombre": "CERTIFICADOS DE DEPOSITO DE AHORRO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122515",
    "nombre": "CERTIFICADOS DE AHORRO DE VALOR CONSTANTE (C.A.V.C.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122520",
    "nombre": "CERTIFICADOS DE CAMBIO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122525",
    "nombre": "CERTIFICADOS CAFETEROS VALORIZABLES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122530",
    "nombre": "CERTIFICADOS ELECTRICOS VALORIZABLES (C.E.V.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122535",
    "nombre": "CERTIFICADOS DE REEMBOLSO TRIBUTARIO (C.E.R.T.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122540",
    "nombre": "CERTIFICADOS DE DESARROLLO TURISTICO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122545",
    "nombre": "CERTIFICADOS DE INVERSION FORESTAL (C.I.F.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "122595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1230",
    "nombre": "Papeles comerciales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "123005",
    "nombre": "EMPRESAS COMERCIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123010",
    "nombre": "EMPRESAS INDUSTRIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123015",
    "nombre": "EMPRESAS DE SERVICIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1235",
    "nombre": "Titulos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "123505",
    "nombre": "TITULOS DE DESARROLLO AGROPECUARIO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123510",
    "nombre": "TITULOS CANJEABLES POR CERTIFICADOS DE CAMBIO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123515",
    "nombre": "TITULOS DE TESORERIA (T.E.S.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123520",
    "nombre": "TITULOS DE PARTICIPACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123525",
    "nombre": "TITULOS DE CREDITO DE FOMENTO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123530",
    "nombre": "TITULOS FINANCIEROS AGROINDUSTRIALES (T.F.A.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123535",
    "nombre": "TITULOS DE AHORRO CAFETERO (T.A.C.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123540",
    "nombre": "TITULOS DE AHORRO NACIONAL (T.A.N.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123545",
    "nombre": "TITULOS ENERGETICOS DE RENTABILIDAD CRECIENTE",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123550",
    "nombre": "TITULOS DE AHORRO EDUCATIVO (T.A.E.)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123555",
    "nombre": "TITULOS FINANCIEROS INDUSTRIALES Y COMERCIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123560",
    "nombre": "TESOROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123565",
    "nombre": "TITULOS DE DEVOLUCION DE IMPUESTOS NACIONALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123570",
    "nombre": "TITULOS INMOBILIARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "123595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1240",
    "nombre": "Aceptaciones bancarias o financieras*",
    "nivel": "cuenta"
  },
  {
    "codigo": "124005",
    "nombre": "BANCOS COMERCIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "124010",
    "nombre": "COMPA├æIAS DE FINANCIAMIENTO COMERCIAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "124015",
    "nombre": "CORPORACIONES FINANCIERAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "124095",
    "nombre": "OTRAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1245",
    "nombre": "Derechos fiduciarios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "124505",
    "nombre": "FIDEICOMISOS DE INVERSION MONEDA NACIONAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "124510",
    "nombre": "FIDEICOMISOS DE INVERSION MONEDA EXTRANJERA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1250",
    "nombre": "Derechos de recompra de inversiones negociadas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "125005",
    "nombre": "ACCIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125010",
    "nombre": "CUOTAS O PARTES DE INTERES SOCIAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125015",
    "nombre": "BONOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125020",
    "nombre": "CEDULAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125025",
    "nombre": "CERTIFICADOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125030",
    "nombre": "PAPELES COMERCIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125035",
    "nombre": "TITULOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125040",
    "nombre": "ACEPTACIONES BANCARIAS O FINANCIERAS125095OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1255",
    "nombre": "Obligatorias*",
    "nivel": "cuenta"
  },
  {
    "codigo": "125505",
    "nombre": "BONOS DE FINANCIAMIENTO ESPECIAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125510",
    "nombre": "BONOS DE FINANCIAMIENTO PRESUPUESTAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125515",
    "nombre": "BONOS PARA DESARROLLO SOCIAL Y SEGURIDAD INTERNA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "125595",
    "nombre": "OTRAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1260",
    "nombre": "Cuentas en participacion*",
    "nivel": "cuenta"
  },
  {
    "codigo": "126099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1295",
    "nombre": "Otras inversiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "129505",
    "nombre": "APORTES EN COOPERATIVAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129510",
    "nombre": "DERECHOS EN CLUBES SOCIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129515",
    "nombre": "ACCIONES O DERECHOS EN CLUBES DEPORTIVOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129520",
    "nombre": "BONOS EN COLEGIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129595",
    "nombre": "DIVERSAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1299",
    "nombre": "Provisiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "129905",
    "nombre": "ACCIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129910",
    "nombre": "CUOTAS O PARTES DE INTERES SOCIAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129915",
    "nombre": "BONOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129920",
    "nombre": "CEDULAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129925",
    "nombre": "CERTIFICADOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129930",
    "nombre": "PAPELES COMERCIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129935",
    "nombre": "TITULOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129940",
    "nombre": "ACEPTACIONES BANCARIAS O FINANCIERAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129945",
    "nombre": "DERECHOS FIDUCIARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129950",
    "nombre": "DERECHOS DE RECOMPRA DE INVERSIONES NEGOCIADAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129955",
    "nombre": "OBLIGATORIAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129960",
    "nombre": "CUENTAS EN PARTICIPACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "129995",
    "nombre": "OTRAS INVERSIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "13",
    "nombre": "Deudores",
    "nivel": "grupo"
  },
  {
    "codigo": "1305",
    "nombre": "Clientes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "130505",
    "nombre": "NACIONALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "130510",
    "nombre": "DEL EXTERIOR",
    "nivel": "subcuenta"
  },
  {
    "codigo": "130515",
    "nombre": "DEUDORES DEL SISTEMA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1310",
    "nombre": "Cuentas corrientes comerciales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "131005",
    "nombre": "CASA MATRIZ",
    "nivel": "subcuenta"
  },
  {
    "codigo": "131010",
    "nombre": "COMPA├æIAS VINCULADAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "131015",
    "nombre": "ACCIONISTAS O SOCIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "131020",
    "nombre": "PARTICULARES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "131095",
    "nombre": "OTRAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1315",
    "nombre": "Cuentas por cobrar a casa matriz*",
    "nivel": "cuenta"
  },
  {
    "codigo": "131505",
    "nombre": "VENTAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "131510",
    "nombre": "PAGOS A NOMBRE DE CASA MATRIZ",
    "nivel": "subcuenta"
  },
  {
    "codigo": "131515",
    "nombre": "VALORES RECIBIDOS POR CASA MATRIZ",
    "nivel": "subcuenta"
  },
  {
    "codigo": "131520",
    "nombre": "PRESTAMOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1320",
    "nombre": "Cuentas por cobrar a vinculados economicos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "132005",
    "nombre": "FILIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "132010",
    "nombre": "SUBSIDIARIAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "132015",
    "nombre": "SUCURSALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1323",
    "nombre": "Cuentas por cobrar  a directores*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1325",
    "nombre": "Cuenta s por cobrar a socios y accionistas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "132505",
    "nombre": "A SOCIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "132510",
    "nombre": "A ACCIONISTAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1328",
    "nombre": "Aportes por cobrar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1330",
    "nombre": "Anticipos y avances*",
    "nivel": "cuenta"
  },
  {
    "codigo": "133005",
    "nombre": "A PROVEEDORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133010",
    "nombre": "A CONTRATISTAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133015",
    "nombre": "A TRABAJADORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133020",
    "nombre": "A AGENTES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133025",
    "nombre": "A CONCESIONARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1332",
    "nombre": "Cuentas de operacion conjunta*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1335",
    "nombre": "Depositos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "133505",
    "nombre": "PARA IMPORTACIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133510",
    "nombre": "PARA SERVICIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133515",
    "nombre": "PARA CONTRATOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133520",
    "nombre": "PARA RESPONSABILIDADES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133525",
    "nombre": "PARA JUICIOS EJECUTIVOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133530",
    "nombre": "PARA ADQUISICION DE ACCIONES, CUOTAS O DERECHOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133535",
    "nombre": "EN GARANTIA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "133595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1340",
    "nombre": "Promesas de compra venta*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1345",
    "nombre": "Ingresos por cobrar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "134505",
    "nombre": "DIVIDENDOS Y/O PARTICIPACIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "134510",
    "nombre": "INTERESES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "134515",
    "nombre": "COMISIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "134520",
    "nombre": "HONORARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "134525",
    "nombre": "SERVICIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "134530",
    "nombre": "ARRENDAMIENTOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "134535",
    "nombre": "CERT POR COBRAR",
    "nivel": "subcuenta"
  },
  {
    "codigo": "134595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1350",
    "nombre": "Retencion sobre contratos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "135095",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1355",
    "nombre": "Anticipo de impuestos y contribuciones o saldos a*",
    "nivel": "cuenta"
  },
  {
    "codigo": "135505",
    "nombre": "ANTICIPO DE IMPUESTOS DE RENTA Y COMPLEMENTARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135510",
    "nombre": "ANTICIPO DE IMPUESTOS DE INDUSTRIA Y COMERCIO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135515",
    "nombre": "RETENCION EN LA FUENTE",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135517",
    "nombre": "IMPUESTO A LAS VENTAS RETENIDO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135518",
    "nombre": "IMPUESTO DE INDUSTRIA Y COMERCIO RETENIDO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135520",
    "nombre": "SOBRANTES EN LIQUIDACION PRIVADA DE IMPUESTOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135525",
    "nombre": "CONTRIBUCIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135530",
    "nombre": "IMPUESTOS DESCONTABLES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "135595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1360",
    "nombre": "Reclamaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "136005",
    "nombre": "A COMPA├æIAS ASEGURADORAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136010",
    "nombre": "A TRANSPORTADORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136015",
    "nombre": "POR TIQUETES AEREOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136095",
    "nombre": "OTRAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1365",
    "nombre": "Cuentas por cobrar a trabajadores*",
    "nivel": "cuenta"
  },
  {
    "codigo": "136505",
    "nombre": "VIVIENDA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136510",
    "nombre": "VEHICULOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136515",
    "nombre": "EDUCACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136520",
    "nombre": "MEDICOS, ODONTOLOGICOS Y SIMILARES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136525",
    "nombre": "CALAMIDAD DOMESTICA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136530",
    "nombre": "RESPONSABILIDADES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "136595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1370",
    "nombre": "Prestamos a particulares*",
    "nivel": "cuenta"
  },
  {
    "codigo": "137005",
    "nombre": "CON GARANTIA REAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "137010",
    "nombre": "CON GARANTIA PERSONAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1380",
    "nombre": "Deudores varios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "138005",
    "nombre": "DEPOSITARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "138010",
    "nombre": "COMISIONISTAS DE BOLSAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "138015",
    "nombre": "FONDO DE INVERSION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "138020",
    "nombre": "CUENTAS POR COBRAR DE TERCEROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "138025",
    "nombre": "PAGOS POR CUENTA DE TERCEROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "138030",
    "nombre": "FONDOS DE INVERSION SOCIAL",
    "nivel": "subcuenta"
  },
  {
    "codigo": "138095",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1385",
    "nombre": "Derechos de recompra de cartera negociada*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1390",
    "nombre": "Deudas de dificil cobro*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1399",
    "nombre": "Provisiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "139905",
    "nombre": "CLIENTES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139910",
    "nombre": "CUENTAS CORRIENTES COMERCIALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139915",
    "nombre": "CUENTAS POR COBRAR A CASA MATRIZ",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139920",
    "nombre": "CUENTAS POR COBRAR A VINCULADOS ECONOMICOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139925",
    "nombre": "CUENTAS POR COBRAR A SOCIOS Y ACCIONISTAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139930",
    "nombre": "ANTICIPOS Y AVANCES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139932",
    "nombre": "CUENTAS DE OPERACION CONJUNTA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139935",
    "nombre": "DEPOSITOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139940",
    "nombre": "PROMESAS DE COMPRAVENTA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139945",
    "nombre": "INGRESOS POR COBRAR",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139950",
    "nombre": "RETENCION SOBRE CONTRATOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139955",
    "nombre": "RECLAMACIONES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139960",
    "nombre": "CUENTAS POR COBRAR A TRABAJADORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139965",
    "nombre": "PRESTAMOS A PARTICULARES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139975",
    "nombre": "DEUDORES VARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "139980",
    "nombre": "DERECHOS DE RECOMPRA DE CARTERA NEGOCIADA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "14",
    "nombre": "Inventarios",
    "nivel": "grupo"
  },
  {
    "codigo": "1405",
    "nombre": "Materias primas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "140599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1410",
    "nombre": "Productos en proceso*",
    "nivel": "cuenta"
  },
  {
    "codigo": "141099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1415",
    "nombre": "Obras de construccion en curso*",
    "nivel": "cuenta"
  },
  {
    "codigo": "141599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1417",
    "nombre": "Obras de urbanismo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "141799",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1420",
    "nombre": "Contratos en ejecucion*",
    "nivel": "cuenta"
  },
  {
    "codigo": "142099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1425",
    "nombre": "Cultivos en desarrollo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "142599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1428",
    "nombre": "Plantaciones agricolas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "142899",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1430",
    "nombre": "Productos terminados*",
    "nivel": "cuenta"
  },
  {
    "codigo": "143005",
    "nombre": "PRODUCTOS MANUFACTURADOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "143010",
    "nombre": "PRODUCTOS EXTRAIDOS Y/O PROCESADOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "143015",
    "nombre": "PRODUCTOS AGRICOLAS Y FORESTALES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "143020",
    "nombre": "SUBPRODUCTOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "143025",
    "nombre": "PRODUCTOS DE PESCA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "143099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1435",
    "nombre": "Mercancias no fabricadas por la empresa*",
    "nivel": "cuenta"
  },
  {
    "codigo": "143599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1440",
    "nombre": "Bienes raices para la venta*",
    "nivel": "cuenta"
  },
  {
    "codigo": "144099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1445",
    "nombre": "Semovientes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "144505",
    "nombre": "ESPECIES MAYORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "144510",
    "nombre": "ESPECIES MENORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "144599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1450",
    "nombre": "Terrenos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "145005",
    "nombre": "POR URBANIZAR",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145010",
    "nombre": "URBANIZADOS POR CONSTRUIR",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145505",
    "nombre": "COMBUSTIBLES Y LUBRICANTES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145510",
    "nombre": "ABONOS Y FERTILIZANTES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145515",
    "nombre": "SEMILLAS TERMINADAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145520",
    "nombre": "FUNGICIDAS Y HERBICIDAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145525",
    "nombre": "MATERIALES Y REPUESTOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145530",
    "nombre": "LOZA Y CRISTALERIA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145535",
    "nombre": "HERRAMIENTAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145540",
    "nombre": "MEDICINAS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145545",
    "nombre": "ELEMENTOS HOSPITALARIOS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145550",
    "nombre": "INSTRUMENTAL QUIRURGICO",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145555",
    "nombre": "DOTACION Y SUMINISTRO A TRABAJADORES",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145560",
    "nombre": "ELEMENTOS DE ROPERIA Y LENCERIA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145595",
    "nombre": "OTROS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "145599",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1460",
    "nombre": "Envases y empaques*",
    "nivel": "cuenta"
  },
  {
    "codigo": "146099",
    "nombre": "AJUSTES POR INFLACION",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1465",
    "nombre": "Inventarios en transito*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1499",
    "nombre": "Provisiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "149905",
    "nombre": "Para obsolescencia",
    "nivel": "subcuenta"
  },
  {
    "codigo": "149910",
    "nombre": "Para diferencia de inventario físico",
    "nivel": "subcuenta"
  },
  {
    "codigo": "149915",
    "nombre": "Para pérdidas de inventarios",
    "nivel": "subcuenta"
  },
  {
    "codigo": "149920",
    "nombre": "Lifo",
    "nivel": "subcuenta"
  },
  {
    "codigo": "15",
    "nombre": "Propiedades, planta y equipo",
    "nivel": "grupo"
  },
  {
    "codigo": "1504",
    "nombre": "Terrenos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "150405",
    "nombre": "Urbanos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "150410",
    "nombre": "Rurales",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1506",
    "nombre": "Materiales proyectos petroleros*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1508",
    "nombre": "Construcciones en curso*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1512",
    "nombre": "Maquinaria y equipos en montaje*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1516",
    "nombre": "Construcciones y edificaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1520",
    "nombre": "Maquinaria y equipo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1524",
    "nombre": "Equipo de oficina*",
    "nivel": "cuenta"
  },
  {
    "codigo": "152405",
    "nombre": "Muebles y enseres",
    "nivel": "subcuenta"
  },
  {
    "codigo": "152410",
    "nombre": "Equipos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1528",
    "nombre": "Equipo de computación y comunicación*",
    "nivel": "cuenta"
  },
  {
    "codigo": "152805",
    "nombre": "Equipos de procesamiento de datos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "152810",
    "nombre": "Equipos de telecomunicaciones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1532",
    "nombre": "Equipo médico-científico*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1536",
    "nombre": "Equipo de hoteles y restaurantes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1540",
    "nombre": "Flota y equipo de transporte*",
    "nivel": "cuenta"
  },
  {
    "codigo": "154005",
    "nombre": "Autos, camionetas y camperos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "154008",
    "nombre": "Camiones, volquetas y furgones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1544",
    "nombre": "Flota y equipo fluvial y/o marítimo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1548",
    "nombre": "Flota y equipo aéreo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1552",
    "nombre": "Flota y equipo férreo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1556",
    "nombre": "Acueductos, plantas y redes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1560",
    "nombre": "Armamento de vigilancia*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1562",
    "nombre": "Envases y empaques*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1564",
    "nombre": "Plantaciones agrícolas y forestales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1568",
    "nombre": "Vías de comunicación*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1572",
    "nombre": "Minas y canteras*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1576",
    "nombre": "Pozos artesianos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1580",
    "nombre": "Yacimientos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1584",
    "nombre": "Semovientes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1588",
    "nombre": "Propiedades, planta y equipo en tránsito*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1592",
    "nombre": "Depreciación acumulada*",
    "nivel": "cuenta"
  },
  {
    "codigo": "159205",
    "nombre": "Construcciones y edificaciones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "159210",
    "nombre": "Maquinaria y equipo",
    "nivel": "subcuenta"
  },
  {
    "codigo": "159215",
    "nombre": "Equipo de oficina",
    "nivel": "subcuenta"
  },
  {
    "codigo": "159220",
    "nombre": "Equipo de computación y comunicación",
    "nivel": "subcuenta"
  },
  {
    "codigo": "159235",
    "nombre": "Flota y equipo de transporte",
    "nivel": "subcuenta"
  },
  {
    "codigo": "1596",
    "nombre": "Depreciación diferida*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1597",
    "nombre": "Amortización acumulada*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1598",
    "nombre": "Agotamiento acumulado*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1599",
    "nombre": "Provisiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "16",
    "nombre": "Intangibles",
    "nivel": "grupo"
  },
  {
    "codigo": "1605",
    "nombre": "Crédito mercantil*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1610",
    "nombre": "Marcas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1615",
    "nombre": "Patentes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1620",
    "nombre": "Concesiones y franquicias*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1625",
    "nombre": "Derechos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1630",
    "nombre": "Know how*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1635",
    "nombre": "Licencias*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1698",
    "nombre": "Depreciación y/o amortización acumulada*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1699",
    "nombre": "Provisiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "17",
    "nombre": "Diferidos",
    "nivel": "grupo"
  },
  {
    "codigo": "1705",
    "nombre": "Gastos pagados por anticipado*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1710",
    "nombre": "Cargos diferidos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1715",
    "nombre": "Costos de exploración por amortizar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1720",
    "nombre": "Costos de explotación y desarrollo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1730",
    "nombre": "Cargos por corrección monetaria diferida*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1798",
    "nombre": "Amortización acumulada*",
    "nivel": "cuenta"
  },
  {
    "codigo": "18",
    "nombre": "Otros activos",
    "nivel": "grupo"
  },
  {
    "codigo": "1805",
    "nombre": "Bienes de arte y cultura*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1895",
    "nombre": "Diversos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1899",
    "nombre": "Provisiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "19",
    "nombre": "Valorizaciones",
    "nivel": "grupo"
  },
  {
    "codigo": "1905",
    "nombre": "De inversiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1910",
    "nombre": "De propiedades, planta y equipo*",
    "nivel": "cuenta"
  },
  {
    "codigo": "1995",
    "nombre": "De otros activos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2",
    "nombre": "PASIVO",
    "nivel": "clase"
  },
  {
    "codigo": "21",
    "nombre": "Obligaciones financieras",
    "nivel": "grupo"
  },
  {
    "codigo": "2105",
    "nombre": "Bancos nacionales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "210510",
    "nombre": "Pagares",
    "nivel": "subcuenta"
  },
  {
    "codigo": "2110",
    "nombre": "Bancos del exterior*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2115",
    "nombre": "Corporaciones financieras*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2120",
    "nombre": "Compañías de financiamiento comercial*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2125",
    "nombre": "Corporaciones de ahorro y vivienda*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2135",
    "nombre": "Entidades financieras del exterior*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2145",
    "nombre": "Obligaciones gubernamentales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2195",
    "nombre": "Otras obligaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "22",
    "nombre": "Proveedores",
    "nivel": "grupo"
  },
  {
    "codigo": "2205",
    "nombre": "Nacionales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2210",
    "nombre": "Del exterior*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2215",
    "nombre": "Cuentas corrientes comerciales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2220",
    "nombre": "Casa matriz*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2225",
    "nombre": "Compañías vinculadas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "23",
    "nombre": "Cuentas por pagar",
    "nivel": "grupo"
  },
  {
    "codigo": "2305",
    "nombre": "Cuentas corrientes comerciales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2310",
    "nombre": "A casa matriz*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2315",
    "nombre": "A compañías vinculadas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2320",
    "nombre": "A contratistas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2330",
    "nombre": "Ordenes de compra por utilizar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2335",
    "nombre": "Costos y gastos por pagar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "233505",
    "nombre": "Gastos financieros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233510",
    "nombre": "Gastos legales",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233515",
    "nombre": "Libros, suscripciones, periódicos y revistas",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233520",
    "nombre": "Comisiones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233525",
    "nombre": "Honorarios",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233530",
    "nombre": "Servicios técnicos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233535",
    "nombre": "Servicios de mantenimiento",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233540",
    "nombre": "Arrendamientos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233545",
    "nombre": "Transportes, fletes y acarreos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233550",
    "nombre": "Servicios públicos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233555",
    "nombre": "Seguros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233560",
    "nombre": "Gastos de viaje",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233565",
    "nombre": "Gastos de representación y relaciones públicas",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233570",
    "nombre": "Servicios aduaneros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233575",
    "nombre": "Misceláneos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233580",
    "nombre": "Ajustes por inflación",
    "nivel": "subcuenta"
  },
  {
    "codigo": "233595",
    "nombre": "Otros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "2340",
    "nombre": "Instalamentos por pagar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2345",
    "nombre": "Acreedores oficiales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2350",
    "nombre": "Regalías por pagar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2355",
    "nombre": "Deudas con accionistas o socios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2360",
    "nombre": "Dividendos o participaciones por pagar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2365",
    "nombre": "Retención en la fuente*",
    "nivel": "cuenta"
  },
  {
    "codigo": "236505",
    "nombre": "Salarios y pagos laborales",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236515",
    "nombre": "Honorarios",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236520",
    "nombre": "Comisiones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236525",
    "nombre": "Servicios",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236530",
    "nombre": "Compras",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236535",
    "nombre": "Rendimientos financieros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236540",
    "nombre": "Arrendamientos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236545",
    "nombre": "Importaciones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236550",
    "nombre": "Por pagos al exterior",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236570",
    "nombre": "Otras retenciones y patrimonio",
    "nivel": "subcuenta"
  },
  {
    "codigo": "236575",
    "nombre": "Autorretenciones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "2367",
    "nombre": "Impuesto a las ventas retenido*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2368",
    "nombre": "Impuesto de industria y comercio retenido*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2370",
    "nombre": "Retenciones y aportes de nómina*",
    "nivel": "cuenta"
  },
  {
    "codigo": "237005",
    "nombre": "Aportes a entidades promotoras de salud EPS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "237006",
    "nombre": "Aportes a administradoras de riesgos profesionales ARP",
    "nivel": "subcuenta"
  },
  {
    "codigo": "237010",
    "nombre": "Aportes a ICBF, SENA y cajas de compensación",
    "nivel": "subcuenta"
  },
  {
    "codigo": "237015",
    "nombre": "Aportes a fondos de pensiones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "237025",
    "nombre": "Embargos judiciales",
    "nivel": "subcuenta"
  },
  {
    "codigo": "237030",
    "nombre": "Libranzas",
    "nivel": "subcuenta"
  },
  {
    "codigo": "237045",
    "nombre": "Fondos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "237095",
    "nombre": "Otros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "2380",
    "nombre": "Acreedores varios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "238030",
    "nombre": "Fondos de cesantías y/o pensiones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "238095",
    "nombre": "Otros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "24",
    "nombre": "Impuestos, gravámenes y tasas",
    "nivel": "grupo"
  },
  {
    "codigo": "2404",
    "nombre": "De renta y complementarios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2408",
    "nombre": "Impuesto sobre las ventas por pagar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "240805",
    "nombre": "IVA generado",
    "nivel": "subcuenta"
  },
  {
    "codigo": "240810",
    "nombre": "IVA descontable",
    "nivel": "subcuenta"
  },
  {
    "codigo": "2412",
    "nombre": "De industria y comercio*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2416",
    "nombre": "A la propiedad raíz*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2420",
    "nombre": "Derechos sobre instrumentos públicos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2424",
    "nombre": "De vehículos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2436",
    "nombre": "De hidrocarburos y minas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2440",
    "nombre": "De regalías e impuestos no clasificados*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2450",
    "nombre": "A los productos importados*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2455",
    "nombre": "A los productos exportados*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2460",
    "nombre": "De valorizaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2495",
    "nombre": "Otros*",
    "nivel": "cuenta"
  },
  {
    "codigo": "25",
    "nombre": "Obligaciones laborales",
    "nivel": "grupo"
  },
  {
    "codigo": "2505",
    "nombre": "Salarios por pagar*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2510",
    "nombre": "Cesantías consolidadas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2515",
    "nombre": "Intereses sobre cesantías*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2520",
    "nombre": "Prima de servicios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2525",
    "nombre": "Vacaciones consolidadas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2530",
    "nombre": "Prestaciones extralegales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2535",
    "nombre": "Cuotas por pagar a administradoras de pensiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2540",
    "nombre": "Indemnizaciones laborales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "26",
    "nombre": "Pasivos estimados y provisiones",
    "nivel": "grupo"
  },
  {
    "codigo": "2610",
    "nombre": "Para obligaciones laborales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2615",
    "nombre": "Para obligaciones fiscales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2630",
    "nombre": "Para mantenimiento y reparaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2635",
    "nombre": "Para contingencias*",
    "nivel": "cuenta"
  },
  {
    "codigo": "27",
    "nombre": "Diferidos",
    "nivel": "grupo"
  },
  {
    "codigo": "2705",
    "nombre": "Ingresos recibidos por anticipado*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2710",
    "nombre": "Abonos diferidos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2715",
    "nombre": "Utilidad diferida en ventas a plazos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2725",
    "nombre": "Impuestos diferidos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "28",
    "nombre": "Otros pasivos",
    "nivel": "grupo"
  },
  {
    "codigo": "2805",
    "nombre": "Anticipos y avances recibidos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2815",
    "nombre": "Ingresos recibidos para terceros*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2825",
    "nombre": "Retención de garantía*",
    "nivel": "cuenta"
  },
  {
    "codigo": "29",
    "nombre": "Bonos y papeles comerciales",
    "nivel": "grupo"
  },
  {
    "codigo": "2905",
    "nombre": "Bonos en circulación*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2910",
    "nombre": "Bonos obligatoriamente convertibles en acciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2915",
    "nombre": "Papeles comerciales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2920",
    "nombre": "Bonos pensionales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "2925",
    "nombre": "Títulos pensionales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "3",
    "nombre": "PATRIMONIO",
    "nivel": "clase"
  },
  {
    "codigo": "31",
    "nombre": "Capital social",
    "nivel": "grupo"
  },
  {
    "codigo": "3105",
    "nombre": "Capital suscrito y pagado*",
    "nivel": "cuenta"
  },
  {
    "codigo": "310505",
    "nombre": "Capital autorizado",
    "nivel": "subcuenta"
  },
  {
    "codigo": "310510",
    "nombre": "Capital por suscribir (DB)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "310515",
    "nombre": "Capital suscrito por cobrar (DB)",
    "nivel": "subcuenta"
  },
  {
    "codigo": "3115",
    "nombre": "Aportes sociales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "3130",
    "nombre": "Capital de personas naturales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "32",
    "nombre": "Superávit de capital",
    "nivel": "grupo"
  },
  {
    "codigo": "33",
    "nombre": "Reservas",
    "nivel": "grupo"
  },
  {
    "codigo": "3305",
    "nombre": "Reservas obligatorias*",
    "nivel": "cuenta"
  },
  {
    "codigo": "3310",
    "nombre": "Reservas estatutarias*",
    "nivel": "cuenta"
  },
  {
    "codigo": "3315",
    "nombre": "Reservas ocasionales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "34",
    "nombre": "Revalorización del patrimonio",
    "nivel": "grupo"
  },
  {
    "codigo": "35",
    "nombre": "Dividendos o participaciones decretados en acciones, cuotas o partes de interés social",
    "nivel": "grupo"
  },
  {
    "codigo": "3505",
    "nombre": "Dividendos decretados en acciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "3510",
    "nombre": "Participaciones decretadas en cuotas o partes de interés social*",
    "nivel": "cuenta"
  },
  {
    "codigo": "36",
    "nombre": "Resultados del ejercicio",
    "nivel": "grupo"
  },
  {
    "codigo": "3605",
    "nombre": "Utilidad del ejercicio*",
    "nivel": "cuenta"
  },
  {
    "codigo": "3610",
    "nombre": "Pérdida del ejercicio*",
    "nivel": "cuenta"
  },
  {
    "codigo": "37",
    "nombre": "Resultados de ejercicios anteriores",
    "nivel": "grupo"
  },
  {
    "codigo": "3705",
    "nombre": "Utilidades o excedentes acumulados*",
    "nivel": "cuenta"
  },
  {
    "codigo": "3710",
    "nombre": "Pérdidas acumuladas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "38",
    "nombre": "Superávit por valorizaciones",
    "nivel": "grupo"
  },
  {
    "codigo": "4",
    "nombre": "INGRESOS",
    "nivel": "clase"
  },
  {
    "codigo": "41",
    "nombre": "Operacionales",
    "nivel": "grupo"
  },
  {
    "codigo": "4105",
    "nombre": "Agricultura, ganadería, caza y silvicultura*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4135",
    "nombre": "Comercio al por mayor y al por menor*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4140",
    "nombre": "Hoteles y restaurantes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4145",
    "nombre": "Transporte, almacenamiento y comunicaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4155",
    "nombre": "Actividades empresariales y de servicios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4160",
    "nombre": "Enseñanza*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4165",
    "nombre": "Servicios sociales y de salud*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4175",
    "nombre": "Devoluciones en ventas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "42",
    "nombre": "No operacionales",
    "nivel": "grupo"
  },
  {
    "codigo": "4210",
    "nombre": "Financieros*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4215",
    "nombre": "Dividendos y participaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4220",
    "nombre": "Arrendamientos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4225",
    "nombre": "Comisiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4230",
    "nombre": "Honorarios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4235",
    "nombre": "Servicios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4245",
    "nombre": "Utilidad en venta de inversiones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4250",
    "nombre": "Recuperaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4255",
    "nombre": "Indemnizaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4295",
    "nombre": "Diversos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "47",
    "nombre": "Ajustes por inflación",
    "nivel": "grupo"
  },
  {
    "codigo": "4705",
    "nombre": "Corrección monetaria*",
    "nivel": "cuenta"
  },
  {
    "codigo": "4710",
    "nombre": "Ajustes por inflación*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5",
    "nombre": "GASTOS",
    "nivel": "clase"
  },
  {
    "codigo": "51",
    "nombre": "Operacionales de administración",
    "nivel": "grupo"
  },
  {
    "codigo": "5105",
    "nombre": "Gastos de personal*",
    "nivel": "cuenta"
  },
  {
    "codigo": "510503",
    "nombre": "Salario integral",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510506",
    "nombre": "Sueldos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510512",
    "nombre": "Jornales",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510515",
    "nombre": "Horas extras y recargos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510518",
    "nombre": "Comisiones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510524",
    "nombre": "Incapacidades",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510527",
    "nombre": "Auxilio de transporte",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510530",
    "nombre": "Cesantías",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510533",
    "nombre": "Intereses sobre cesantías",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510536",
    "nombre": "Prima de servicios",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510539",
    "nombre": "Vacaciones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510542",
    "nombre": "Primas extralegales",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510545",
    "nombre": "Auxilios",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510548",
    "nombre": "Bonificaciones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510551",
    "nombre": "Dotación y suministro a trabajadores",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510563",
    "nombre": "Capacitación al personal",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510568",
    "nombre": "Aportes a administradoras de riesgos profesionales ARP",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510569",
    "nombre": "Aportes a entidades promotoras de salud EPS",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510570",
    "nombre": "Aportes a fondos de pensiones y/o cesantías",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510572",
    "nombre": "Aportes a cajas de compensación familiar",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510575",
    "nombre": "Aportes ICBF",
    "nivel": "subcuenta"
  },
  {
    "codigo": "510578",
    "nombre": "SENA",
    "nivel": "subcuenta"
  },
  {
    "codigo": "5110",
    "nombre": "Honorarios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5115",
    "nombre": "Impuestos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5120",
    "nombre": "Arrendamientos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5130",
    "nombre": "Seguros*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5135",
    "nombre": "Servicios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "513505",
    "nombre": "Aseo y vigilancia",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513510",
    "nombre": "Temporales",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513515",
    "nombre": "Asistencia técnica",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513520",
    "nombre": "Procesamiento electrónico de datos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513525",
    "nombre": "Acueducto y alcantarillado",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513530",
    "nombre": "Energía eléctrica",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513535",
    "nombre": "Teléfono",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513540",
    "nombre": "Correo, portes y telegramas",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513545",
    "nombre": "Fax y télex",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513550",
    "nombre": "Transporte, fletes y acarreos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "513595",
    "nombre": "Otros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "5140",
    "nombre": "Gastos legales*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5145",
    "nombre": "Mantenimiento y reparaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5150",
    "nombre": "Adecuaciones e instalación*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5155",
    "nombre": "Gastos de viaje*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5160",
    "nombre": "Depreciaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5195",
    "nombre": "Diversos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "519510",
    "nombre": "Libros, suscripciones, periódicos y revistas",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519515",
    "nombre": "Música ambiental",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519520",
    "nombre": "Gastos de representación y relaciones públicas",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519525",
    "nombre": "Elementos de aseo y cafetería",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519530",
    "nombre": "Útiles, papelería y fotocopias",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519535",
    "nombre": "Combustibles y lubricantes",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519545",
    "nombre": "Taxis y buses",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519560",
    "nombre": "Casino y restaurante",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519565",
    "nombre": "Parqueaderos",
    "nivel": "subcuenta"
  },
  {
    "codigo": "519595",
    "nombre": "Otros",
    "nivel": "subcuenta"
  },
  {
    "codigo": "52",
    "nombre": "Operacionales de ventas",
    "nivel": "grupo"
  },
  {
    "codigo": "5205",
    "nombre": "Gastos de personal*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5210",
    "nombre": "Honorarios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5215",
    "nombre": "Impuestos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5220",
    "nombre": "Arrendamientos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5235",
    "nombre": "Servicios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5250",
    "nombre": "Adecuaciones e instalación*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5255",
    "nombre": "Gastos de viaje*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5295",
    "nombre": "Diversos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "53",
    "nombre": "No operacionales",
    "nivel": "grupo"
  },
  {
    "codigo": "5305",
    "nombre": "Financieros*",
    "nivel": "cuenta"
  },
  {
    "codigo": "530505",
    "nombre": "Gastos bancarios",
    "nivel": "subcuenta"
  },
  {
    "codigo": "530515",
    "nombre": "Comisiones",
    "nivel": "subcuenta"
  },
  {
    "codigo": "530520",
    "nombre": "Intereses",
    "nivel": "subcuenta"
  },
  {
    "codigo": "5310",
    "nombre": "Pérdida en venta y retiro de bienes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5315",
    "nombre": "Gastos extraordinarios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "5395",
    "nombre": "Gastos diversos*",
    "nivel": "cuenta"
  },
  {
    "codigo": "54",
    "nombre": "Impuesto de renta y complementarios",
    "nivel": "grupo"
  },
  {
    "codigo": "5405",
    "nombre": "Impuesto de renta y complementarios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "59",
    "nombre": "Ganancias y pérdidas",
    "nivel": "grupo"
  },
  {
    "codigo": "5905",
    "nombre": "Ganancias y pérdidas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "6",
    "nombre": "COSTOS DE VENTAS",
    "nivel": "clase"
  },
  {
    "codigo": "61",
    "nombre": "Costo de ventas y de prestación de servicios",
    "nivel": "grupo"
  },
  {
    "codigo": "6135",
    "nombre": "Comercio al por mayor y al por menor*",
    "nivel": "cuenta"
  },
  {
    "codigo": "6140",
    "nombre": "Hoteles y restaurantes*",
    "nivel": "cuenta"
  },
  {
    "codigo": "6145",
    "nombre": "Transporte, almacenamiento y comunicaciones*",
    "nivel": "cuenta"
  },
  {
    "codigo": "6155",
    "nombre": "Actividades empresariales y de servicios*",
    "nivel": "cuenta"
  },
  {
    "codigo": "62",
    "nombre": "Compras",
    "nivel": "grupo"
  },
  {
    "codigo": "6205",
    "nombre": "De mercancías*",
    "nivel": "cuenta"
  },
  {
    "codigo": "6210",
    "nombre": "Compra de devoluciones en ventas*",
    "nivel": "cuenta"
  },
  {
    "codigo": "6225",
    "nombre": "Devoluciones en compras*",
    "nivel": "cuenta"
  },
  {
    "codigo": "7",
    "nombre": "COSTOS DE PRODUCCIÓN O DE OPERACIÓN",
    "nivel": "clase"
  },
  {
    "codigo": "71",
    "nombre": "Materia prima",
    "nivel": "grupo"
  },
  {
    "codigo": "72",
    "nombre": "Mano de obra directa",
    "nivel": "grupo"
  },
  {
    "codigo": "73",
    "nombre": "Costos indirectos",
    "nivel": "grupo"
  },
  {
    "codigo": "74",
    "nombre": "Contratos de servicios",
    "nivel": "grupo"
  },
  {
    "codigo": "8",
    "nombre": "CUENTAS DE ORDEN DEUDORAS",
    "nivel": "clase"
  },
  {
    "codigo": "81",
    "nombre": "Derechos contingentes",
    "nivel": "grupo"
  },
  {
    "codigo": "82",
    "nombre": "Deudoras fiscales",
    "nivel": "grupo"
  },
  {
    "codigo": "83",
    "nombre": "Deudoras de control",
    "nivel": "grupo"
  },
  {
    "codigo": "84",
    "nombre": "Derechos contingentes por contra (CR)",
    "nivel": "grupo"
  },
  {
    "codigo": "85",
    "nombre": "Deudoras fiscales por contra (CR)",
    "nivel": "grupo"
  },
  {
    "codigo": "86",
    "nombre": "Deudoras de control por contra (CR)",
    "nivel": "grupo"
  },
  {
    "codigo": "9",
    "nombre": "CUENTAS DE ORDEN ACREEDORAS",
    "nivel": "clase"
  },
  {
    "codigo": "91",
    "nombre": "Responsabilidades contingentes",
    "nivel": "grupo"
  },
  {
    "codigo": "92",
    "nombre": "Acreedoras fiscales",
    "nivel": "grupo"
  },
  {
    "codigo": "93",
    "nombre": "Acreedoras de control",
    "nivel": "grupo"
  },
  {
    "codigo": "94",
    "nombre": "Responsabilidades contingentes por contra (DB)",
    "nivel": "grupo"
  },
  {
    "codigo": "95",
    "nombre": "Acreedoras fiscales por contra (DB)",
    "nivel": "grupo"
  },
  {
    "codigo": "96",
    "nombre": "Acreedoras de control por contra (DB)",
    "nivel": "grupo"
  }
];
