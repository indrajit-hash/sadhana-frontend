-- Fix: log_jr_changes trigger referenced non-existent 'jr_status' column (should be 'status_id')
CREATE OR REPLACE FUNCTION log_jr_changes() RETURNS trigger AS $fn$
DECLARE
  tracked_fields TEXT[] := ARRAY[
    'status_id', 'client_id', 'end_user_client_id', 'jr_lead_id',
    'priority', 'published_on_website', 'actual_closure_date'
  ];
  field TEXT;
  old_val TEXT;
  new_val TEXT;
  evt_type TEXT;
BEGIN
  FOREACH field IN ARRAY tracked_fields LOOP
    EXECUTE format('SELECT ($1).%I::TEXT, ($2).%I::TEXT', field, field)
      INTO old_val, new_val USING OLD, NEW;
    IF old_val IS DISTINCT FROM new_val THEN
      IF field = 'status_id' THEN evt_type := 'status_changed';
      ELSE evt_type := 'field_changed';
      END IF;
      INSERT INTO activity_log (
        organization_id, entity_type, entity_id,
        event_type, field_name, old_value, new_value, actor_id
      ) VALUES (
        NEW.organization_id, 'job_requisition', NEW.id,
        evt_type, field, old_val, new_val,
        NULLIF(current_setting('app.current_user_id', true), '')::UUID
      );
    END IF;
  END LOOP;
  RETURN NEW;
END;
$fn$ LANGUAGE plpgsql;

-- Backfill cnx_recruiter_id on existing JRs based on CSV recruiter-to-JR mappings

DO $$
DECLARE
  _org_id UUID;
BEGIN
  SELECT id INTO _org_id FROM organizations LIMIT 1;

  -- For each recruiter, update their associated JRs
  -- Manashi Bhowmik
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Manashi Bhowmik' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-BF-TL-01','CNX-TP-QA-02','CNX-SP-QA-02','CNX-BF-VTL-01','CNX-BF-VQA-01','CNX-BF-MQA-01','NCNX-ML-TL-01','CNX-TP-PT-04','CNX-AT-WFMS-01','CNX-TP-QA-01','CNX-VM-CT-01') AND cnx_recruiter_id IS NULL;

  -- Tanya Priya
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Tanya Priya' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-EM-PT-01','CNX-EM-QA-01') AND cnx_recruiter_id IS NULL;

  -- Alfiya Peerjade
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Alfiya Peerjade' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TR-MUM-01','CNX-AL-QA-01','CNX-TP-QTL-01','CNX-JP-QM-01','CNX-TP-QA-04','CNX-AT-SM-03','CNX-TP-SQE-01','CNX-TECH-QA-01') AND cnx_recruiter_id IS NULL;

  -- Alisha Dvaz
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Alisha Dvaz' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TP-TL-01','CNX-TP-TL-02','CNX-AL-TL-01','CNX-PP-OM-01','CNX-MB-AM-01','CNX-SH-TL-01','CNX-TP-SM-02') AND cnx_recruiter_id IS NULL;

  -- Amrit
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Amrit' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-FAO-TL-03','CNX-BP-TL-03','CNX-UN-QM-01') AND cnx_recruiter_id IS NULL;

  -- Anamika
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Anamika' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('NCNX-IL-TM-01','CNX-SP-SPS-01','CNX-MT-AD-01','CNX-TP-SM-01','CNX-MT-QE-01') AND cnx_recruiter_id IS NULL;

  -- Anju
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Anju' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-BP-MLH-01','CNX-DAL-TL-01') AND cnx_recruiter_id IS NULL;

  -- Aradhana
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Aradhana' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-SR-UW-02','CNX-SP-RC-04') AND cnx_recruiter_id IS NULL;

  -- Cornell A
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Cornell A' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-WFM-AF-01','CNX-OXY-QA-02','CNX-OXY-STQ-01','CNX-HB-RTA-02','CNX-TC-PT-02','CNX-AN-SME-01') AND cnx_recruiter_id IS NULL;

  -- Deshik
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Deshik' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TDS-TSA-01') AND cnx_recruiter_id IS NULL;

  -- Divya S
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Divya S' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TDS-TL-01','CNX-TDS-TSA-01','CNX-FAO-GL-01','CNX-FAO-TL-01','CNX-FAO-TL-02','CNX-FAO-TL-03','CNX-SI-BA-01','CNX-FAO-TL-04') AND cnx_recruiter_id IS NULL;

  -- Divya Shetty
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Divya Shetty' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TECH-TL-02') AND cnx_recruiter_id IS NULL;

  -- Ekta
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Ekta' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-MT-CT-01','CNX-VA-TL-01','CNX-SQA-TC-01','CNX-WF-RTA-01','CNX-AT-QTL-01') AND cnx_recruiter_id IS NULL;

  -- Fathima
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Fathima' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-DB-TL-01','CNX-MT-QM-01','CNX-TTQ-QM-01','CNX-OXY-TL-03','CNX-BP-QA-02','CNX-BP-TL-05','CNX-CP-TL-01') AND cnx_recruiter_id IS NULL;

  -- Harini
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Harini' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-IN-OM-01','CNX-HC-TL-04','CNX-MX-WFM-01','CNX-BP-TM-01','CNX-MT-TQM-01','CNX-WL-PT-02') AND cnx_recruiter_id IS NULL;

  -- Isha Maheshwari
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Isha Maheshwari' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-UGH-SME-01') AND cnx_recruiter_id IS NULL;

  -- Kalpana
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Kalpana' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-BB-TM-01','CNX-WF-WM-01','CNX-SGB-PT-01','CNX-SGB-QA-01','CNX-SP-RC-02','CNX-AT-OM-02','CNX-AT-SQ-02','CNX-FNT-TL-01','CNX-MT-OM-01','CNX-WB-TL-01') AND cnx_recruiter_id IS NULL;

  -- Laboni Dasgupta
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Laboni Dasgupta' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-AT-PT-01') AND cnx_recruiter_id IS NULL;

  -- Lomas
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Lomas' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-VAM-01') AND cnx_recruiter_id IS NULL;

  -- Mamtha
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Mamtha' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-BP-TL-01','CNX-IP-PT-01','CNX-IP-QE-01') AND cnx_recruiter_id IS NULL;

  -- Mritunjoy Das
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Mritunjoy Das' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-B2B-BI-01','CNX-B2B-SM-01','CNX-TDS-CAS-01','CNX-B2B-AM-02') AND cnx_recruiter_id IS NULL;

  -- Neha
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Neha' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TDS-OPS-01','CNX-TDS-HC-02','CNX-MP-QM-01','CNX-BF-QTM-01','CNX-BF-QM-01','CNX-BF-TL-02','CNX-GG-STL-01','CNX-GG-TM-01') AND cnx_recruiter_id IS NULL;

  -- Niharika
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Niharika' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TDS-OPM-01','CNX-GL-TM-01','CNX-BSP-TR-01','CNX-GG-OM-01','CNX-PM-VTL-01','CNX-WS-APS-01') AND cnx_recruiter_id IS NULL;

  -- Nikita Malunjkar
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Nikita Malunjkar' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-AT-TL-01','CNX-AT-SQ-01','CNX-AT-QE-01','CNX-TL-QA-01','CNX-TECH-TL-01','CNX-TC-TL-01','CNX-SER-SF-01','CNX-AP-QTL-01','CNX-OXY-TL-02','CNX-OPT-TL-01') AND cnx_recruiter_id IS NULL;

  -- Pallavi
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Pallavi' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-SP-RC-01') AND cnx_recruiter_id IS NULL;

  -- Paromita
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Paromita' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-BP-SLI-01','CNX-KL-SL-01','CNX-TR-CW-01','CNX-TR-QC-01','CNX-SI-BA-02','CNX-TP-SO-01') AND cnx_recruiter_id IS NULL;

  -- Pooja
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Pooja' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('NCNX-SM-SD-01','CNX-KPT-TL-01','NCNX-SM-SATS-01','CNX-TRI-TL-01','CNX-ABB-SM-01') AND cnx_recruiter_id IS NULL;

  -- Pooja Meshram
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Pooja Meshram' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-HB-RTA-01') AND cnx_recruiter_id IS NULL;

  -- Prabhleen
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Prabhleen' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-OXY-PT-01','CNX-OXY-OM-01','CNX-OXY-TL-01') AND cnx_recruiter_id IS NULL;

  -- Praseetha
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Praseetha' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-IN-OM-01','CNX-TP-QM-01','CNX-TR-TM-01') AND cnx_recruiter_id IS NULL;

  -- Preethi
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Preethi' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-PEP-AD-01','CNX-TDS-TSA-01','CNX-SGB-BCT-01') AND cnx_recruiter_id IS NULL;

  -- Princy
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Princy' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TDS-QA-01','CNX-HC-PT-01','CNX-TDS-PT-01','CNX-TP-QA-03','CNX-VMO-TL-01','CNX-KR-OM-01','CNX-GG-TL-01','CNX-WS-WFM-01','CNX-SGB-TL-02','CNX-WS-WFA-01','CNX-AT-OM-01','CNX-WFM-SPA-01') AND cnx_recruiter_id IS NULL;

  -- Priyanka Sharma
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Priyanka Sharma' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-LH-RP-01','CNX-WS-SA-01','CNX-WS-MPS-01','CNX-WF-PM-01','CNX-EG-DM-01','CNX-TP-TM-02','CNX-UB-QM-01') AND cnx_recruiter_id IS NULL;

  -- Pyns
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Pyns' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-MT-OM-02','CNX-CO-QM-01','CNX-PM-CT-01','CNX-BP-SCT-01','CNX-BP-TL-04','CNX-THR-SME-01') AND cnx_recruiter_id IS NULL;

  -- Ramya
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Ramya' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-AM-TA-01','CNX-BLR-TM-01','CNX-BLR-OM-01','CNX-BLR-QM-01','CNX-GGN-AM-01','CNX-TEC-SM-01','CNX-FAO-SF-01','CNX-FT-AD-01','CNX-TR-GD-01','CNX-TCH-TL-01','CNX-SP-RC-03','CNX-TR-TL-03') AND cnx_recruiter_id IS NULL;

  -- Rashi
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Rashi' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TC-PT-01','CNX-WL-SM-01','CNX-SGB-TTL-01','CNX-AT-TR-02','CNX-IL-TL-01','CNX-AT-TTL-01','CNX-NO-PT-01','CNX-TEL-PT-01') AND cnx_recruiter_id IS NULL;

  -- Rashmi
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Rashmi' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-MT-QM-02') AND cnx_recruiter_id IS NULL;

  -- Reecha
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Reecha' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-AT-TL-02') AND cnx_recruiter_id IS NULL;

  -- Reena
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Reena' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TDS-KTL-01','CNX-TDS-PT-02','CNX-TDS-QA-02','CNX-EC-CT-01','CNX-DL-BTL-01','CNX-TR-CT-01','CNX-HC-QA-01') AND cnx_recruiter_id IS NULL;

  -- Reshma
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Reshma' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-AT-SM-01','CNX-BP-SME-01','CNX-BP-PT-01','CNX-BP-QE-01','CNX-IP-TL-01','CNX-UN-SP-01') AND cnx_recruiter_id IS NULL;

  -- Rishabh Pandey
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Rishabh Pandey' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TM-PT-01','CNX-TP-OM-02','CNX-TM-TL-01','CNX-TM-QA-01','CNX-HC-OM-02','CNX-UB-TL-01') AND cnx_recruiter_id IS NULL;

  -- Ruma Datta
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Ruma Datta' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TR-TL-01','CNX-AT-RTA-01','CNX-WL-SQE-01') AND cnx_recruiter_id IS NULL;

  -- Sadiyah
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Sadiyah' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-PM-CT-01','CNX-WF-APS-01','CNX-IP-OM-02','CNX-BP-PT-02','CNX-BP-OM-01','CNX-OPT-CT-01') AND cnx_recruiter_id IS NULL;

  -- Sakshi Bhardwaj
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Sakshi Bhardwaj' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-SP-QM-01','CNX-SP-ST-01','CNX-BB-OM-01','CNX-SGB-TL-01','CNX-WL-QM-01','CNX-AT-TM-01','CNX-MT-QM-03','CNX-BP-TLS-01','CNX-FNT-OM-01') AND cnx_recruiter_id IS NULL;

  -- Santhosh
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Santhosh' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-SP-CT-01','CNX-SR-UW-01') AND cnx_recruiter_id IS NULL;

  -- Sharon
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Sharon' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-AL-QM-01','CNX-PM-MQS-01','CNX-TP-CT-02','CNX-WF-AN-01','CNX-HS-TL-01','CNX-TP-CT-03','CNX-HC-TL-03','CNX-AT-TR-01','CNX-IP-OM-01','CNX-TY-OM-01','CNX-PP-TL-01','CNX-OXY-OM-02','CNX-AN-OM-01') AND cnx_recruiter_id IS NULL;

  -- Shikha
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Shikha' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TDS-B2B-01') AND cnx_recruiter_id IS NULL;

  -- Shilpi
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Shilpi' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-EG-AN-01','CNX-WF-RTA-03','CNX-OXY-QA-01','CNX-NO-TM-01','CNX-WF-RTA-04') AND cnx_recruiter_id IS NULL;

  -- Shruti Srivastava
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Shruti Srivastava' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-SI-TL-01','CNX-SI-CT-01') AND cnx_recruiter_id IS NULL;

  -- Sirisha Jonnada
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Sirisha Jonnada' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-BR-QA-01','CNX-BR-QM-01','CNX-BR-PT-01','CNX-BR-TL-01') AND cnx_recruiter_id IS NULL;

  -- Sougata
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Sougata' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-SOUGATA-01') AND cnx_recruiter_id IS NULL;

  -- Sourav
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Sourav' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-GL-TL-01','CNX-PN-OPS-01','CNX-AL-PT-01','NCNX-ML-TL-01','CNX-SER-TL-01','CNX-TP-SME-01','CNX-TP-OM-01','CNX-FT-OM-01','CNX-AT-SM-02','CNX-AT-WF-01') AND cnx_recruiter_id IS NULL;

  -- Sowmya
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Sowmya' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-WF-RTA-02','CNX-WL-SQE-01','CNX-TT-SQA-01','CNX-TC-QA-01','CNX-CP-QA-01','CNX-CP-SME-01') AND cnx_recruiter_id IS NULL;

  -- Swarna
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Swarna' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-SP-RC-05') AND cnx_recruiter_id IS NULL;

  -- Tripti Madan
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Tripti Madan' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TRIPTI-01') AND cnx_recruiter_id IS NULL;

  -- Veena
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Veena' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-TR-TL-02','CNX-WL-TL-01','CNX-MT-OM-03','CNX-BP-VA-01','CNX-BP-TL-02','CNX-OXY-OM-03','CNX-OXY-QA-03','CNX-OXY-PT-03','CNX-OXY-PT-02') AND cnx_recruiter_id IS NULL;

  -- Vidya
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Vidya' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-NO-CD-01','CNX-BP-MLH-01','CNX-QB-GD-01','CNX-NO-ACD-01','CNX-FC-QM-01') AND cnx_recruiter_id IS NULL;

  -- Vinod M
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Vinod M' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-NO-MCD-01') AND cnx_recruiter_id IS NULL;

  -- Vishesh Srivastava
  UPDATE job_requisitions SET cnx_recruiter_id = (SELECT id FROM cnx_recruiters WHERE name = 'Vishesh Srivastava' AND organization_id = _org_id LIMIT 1)
  WHERE UPPER(jr_number) IN ('CNX-AMZ-CS-01') AND cnx_recruiter_id IS NULL;

END $$;
