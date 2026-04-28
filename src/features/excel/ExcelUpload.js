import React, { useState, useEffect } from 'react';
import { Upload, Button, Table, Card, message, Alert, Modal, Spin, Input, Select, Space, Tag, Tabs, Divider } from 'antd';
import { UploadOutlined, ExclamationCircleOutlined, ReloadOutlined, SearchOutlined, FilterOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import axios from 'axios';

const { Option } = Select;
const { TabPane } = Tabs;

// Helper to convert Excel date number to Date object
const excelSerialDateToJSDate = (serial) => {
  if (typeof serial === 'number' && serial > 0) {
    const unixTimestamp = (serial - (25569)) * 86400 * 1000;
    const date = new Date(unixTimestamp);
    // Adjust for timezone offset to get local date
    return new Date(date.getTime() + (date.getTimezoneOffset() * 60 * 1000));
  }
  return null;
};

const ExcelUpload = () => {
  const [data, setData] = useState([]); 
  const [loading, setLoading] = useState(false); 
  const [uploading, setUploading] = useState(false); 
  const [uploadErrors, setUploadErrors] = useState([]); 
  
  // Search and filter states
  const [searchText, setSearchText] = useState('');
  const [selectedRegions, setSelectedRegions] = useState([]);
  const [selectedSiteTypes, setSelectedSiteTypes] = useState([]);
  const [selectedPriorities, setSelectedPriorities] = useState([]);
  const [selectedConfigurations, setSelectedConfigurations] = useState([]);

  // Fetch initial site data on component mount
  useEffect(() => {
    fetchSiteData();
  }, []);

  /**
   * Fetches site data from the backend API.
   * Handles different response formats and sets the data state.
   */
  const fetchSiteData = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/sites');
      
      let responseData = response.data;
      // Adjust to handle direct array or object with 'data' property
      if (responseData && responseData.data && Array.isArray(responseData.data)) {
        responseData = responseData.data;
      } else if (!Array.isArray(responseData)) {
        responseData = []; 
      }
      
      // Map data for Ant Design Table, ensuring a unique key
      setData(responseData.map((item) => ({ ...item, key: item._id })));
    } catch (error) {
      console.error('Error fetching data:', error);
      message.error('Failed to fetch site data. Please check server connection.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Extracts unique values for filter dropdowns from the current dataset.
   * @param {string} field - The field name to extract unique values from.
   * @returns {string[]} An array of unique, sorted values.
   */
  const getUniqueValues = (field) => {
    const values = data.map(item => item[field]).filter(value => value && String(value).trim() !== '' && String(value).trim().toLowerCase() !== 'n/a');
    return [...new Set(values)].sort();
  };

  // Dynamically generated filter options
  const uniqueRegions = getUniqueValues('Region');
  const uniqueSiteTypes = getUniqueValues('Sites_Type');
  const uniquePriorities = getUniqueValues('Sites_Priority');
  const uniqueConfigurations = getUniqueValues('Sites_Configuration_Outdoor_Indoor');

  /**
   * Filters the site data based on search text and selected filter options.
   * @returns {Array} The filtered array of site records.
   */
  const filteredData = data.filter(item => {
    const matchesSearch = !searchText || 
      Object.values(item).some(value => 
        value && value.toString().toLowerCase().includes(searchText.toLowerCase())
      );

    const matchesRegion = selectedRegions.length === 0 || selectedRegions.includes(item.Region);
    const matchesSiteType = selectedSiteTypes.length === 0 || selectedSiteTypes.includes(item.Sites_Type);
    const matchesPriority = selectedPriorities.length === 0 || selectedPriorities.includes(item.Sites_Priority);
    const matchesConfiguration = selectedConfigurations.length === 0 || selectedConfigurations.includes(item.Sites_Configuration_Outdoor_Indoor);

    return matchesSearch && matchesRegion && matchesSiteType && matchesPriority && matchesConfiguration;
  });

  /**
   * Clears all active search and filter criteria.
   */
  const clearAllFilters = () => {
    setSearchText('');
    setSelectedRegions([]);
    setSelectedSiteTypes([]);
    setSelectedPriorities([]);
    setSelectedConfigurations([]);
  };

  /**
   * Renders a date string in a human-readable format.
   * @param {string} text - The date string to render.
   * @returns {string} Formatted date string or 'N/A'.
   */
  const renderDate = (text) => {
    if (!text) return 'N/A';
    try {
      const date = new Date(text);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleDateString(); // Example: 'MM/DD/YYYY'
    } catch (e) {
      return 'Invalid Date';
    }
  };

  /**
   * Renders boolean-like text with a colored Ant Design Tag.
   * @param {string} text - The text to render (e.g., 'YES', 'NO', 'OK', 'PROB').
   * @param {Object} mapping - An object mapping text to tag colors.
   * @returns {JSX.Element} Ant Design Tag component.
   */
  const renderBoolean = (text, mapping) => {
    const normalizedText = String(text || '').toUpperCase();
    const color = mapping[normalizedText] || 'default';
    return <Tag color={color}>{text || 'N/A'}</Tag>;
  };

  // Common render function for nested data, using optional chaining
  const renderNested = (item, path, formatter = (t) => t) => {
    const parts = path.split('.');
    let value = item;
    for (const part of parts) {
      if (value === undefined || value === null) return 'N/A';
      value = value[part];
    }
    return formatter(value);
  };

  // Render for nested array access (e.g., generators[0].brand)
  const renderNestedArray = (item, arrayPath, index, field, formatter = (t) => t) => {
    const array = renderNested(item, arrayPath);
    if (!Array.isArray(array) || !array[index]) return 'N/A';
    return formatter(array[index][field]);
  };

  // --- Column Groups ---

  // Basic site information columns (using top-level fields)
  const basicColumns = [
    { title: 'No', dataIndex: 'No', key: 'No', width: 60, fixed: 'left', render: (text) => text || 'N/A' },
    { 
      title: 'Region', 
      dataIndex: 'Region', 
      key: 'Region', 
      width: 120, 
      render: (text) => <Tag color={text ? 'blue' : 'default'}>{text || 'N/A'}</Tag>,
    },
    { title: 'TENANT ID', dataIndex: 'TENANT_ID', key: 'TENANT_ID', width: 120, render: (text) => text || 'N/A' },
    { title: 'IHS ID', dataIndex: 'IHS_ID', key: 'IHS_ID', width: 120, render: (text) => text || 'N/A' },
    { title: 'Site Name', dataIndex: 'Site_Name', key: 'Site_Name', width: 180, render: (text) => <span style={{ fontWeight: 'bold' }}>{text || 'Unnamed site'}</span> },
    { title: 'IHS ID SITE', dataIndex: 'IHS_ID_SITE', key: 'IHS_ID_SITE', width: 150, render: (text) => text || 'N/A' },
    { title: 'GRATO Cluster', dataIndex: 'GRATO_Cluster', key: 'GRATO_Cluster', width: 150, render: (text) => text || 'N/A' },
    { title: 'Sites Type', dataIndex: 'Sites_Type', key: 'Sites_Type', width: 120, render: (text) => <Tag color={text ? 'green' : 'default'}>{text || 'N/A'}</Tag> },
    { title: 'Sites Priority', dataIndex: 'Sites_Priority', key: 'Sites_Priority', width: 120, render: (text) => renderBoolean(text, { 'HIGH': 'red', 'MEDIUM': 'orange', 'LOW': 'green', 'P1': 'red', 'P2': 'orange', 'P3': 'blue', 'P4': 'green' }) },
    { title: 'Power Topology', dataIndex: 'Sites_Power_Topology', key: 'Sites_Power_Topology', width: 150, render: (text) => text || 'N/A' },
    { title: 'Actual Power Topology', dataIndex: 'actual_power_topology', key: 'actual_power_topology', width: 150, render: (text) => text || 'N/A' },
    { title: 'Site Config (Outdoor/Indoor)', dataIndex: 'Sites_Configuration_Outdoor_Indoor', key: 'Sites_Configuration_Outdoor_Indoor', width: 200, render: (text) => text || 'N/A' },
    { title: 'Proposed SBCs Distribution', dataIndex: 'Proposed_SBCs_Distribution', key: 'Proposed_SBCs_Distribution', width: 180, render: (text) => text || 'N/A' },
    { title: 'Site Date Check', dataIndex: 'date_check', key: 'date_check', width: 130, render: renderDate }, // Top-level date_check
  ];

  // Site visit columns (referencing aggregated/current fields derived from latest visit record)
  const visitColumns = [
    { title: 'Last Operator', dataIndex: 'operator', key: 'operator', width: 120, render: (text, record) => <Tag color="blue">{record.visit_records?.[0]?.operator || 'N/A'}</Tag> },
    { title: 'Last Technician', dataIndex: 'last_technician', key: 'last_technician', width: 150, render: (text) => text || 'N/A' },
    { title: 'Last Visit Date', dataIndex: 'last_visit_date', key: 'last_visit_date', width: 130, render: renderDate },
    { title: 'Prev. Visit Date', dataIndex: 'previous_visit_date', key: 'previous_visit_date', width: 160, render: (text, record) => renderDate(record.visit_records?.[0]?.previous_visit_date) },
    { title: 'Hours Passed', dataIndex: 'hours_between_visits', key: 'hours_between_visits', width: 100, render: (text, record) => renderNestedArray(record, 'visit_records', 0, 'hours_between_visits') || 'N/A' },
    { title: 'Type of Visit', dataIndex: 'type_of_visit', key: 'type_of_visit', width: 120, render: (text, record) => <Tag color="purple">{record.visit_records?.[0]?.type_of_visit || 'N/A'}</Tag> },
    { title: 'Total Visits', dataIndex: 'total_visits', key: 'total_visits', width: 100, render: (text) => text || 0 },
    { title: 'Days Since Last Visit', dataIndex: 'days_since_last_visit', key: 'days_since_last_visit', width: 160, render: (text) => text !== null ? text : 'N/A' },
    { title: 'Is Overdue', dataIndex: 'is_overdue', key: 'is_overdue', width: 100, render: (text) => renderBoolean(text ? 'YES' : 'NO', { 'YES': 'red', 'NO': 'green' }) },
    { title: 'Visit Comments', dataIndex: 'visit_comments', key: 'visit_comments', width: 250, render: (text, record) => renderNestedArray(record, 'visit_records', 0, 'visit_comments') || 'N/A' },
  ];

  // Power system columns (referencing current_electrical_system)
  const powerColumns = [
    { title: 'Earthing (OHM)', dataIndex: 'current_electrical_system.earthing_ohm', key: 'earthing_ohm', width: 120, render: (text, record) => renderNested(record, 'current_electrical_system.earthing_ohm') },
    { title: 'ENEO Working', dataIndex: 'current_electrical_system.eneo_working', key: 'eneo_working', width: 120, render: (text, record) => renderBoolean(renderNested(record, 'current_electrical_system.eneo_working'), { 'YES': 'green', 'NO': 'red', 'YES': 'green', 'NO': 'red' }) },
    { title: 'Phase Type', dataIndex: 'current_electrical_system.phase_type', key: 'phase_type', width: 100, render: (text, record) => <Tag>{renderNested(record, 'current_electrical_system.phase_type') || 'N/A'}</Tag> },
    { title: 'N-PH1 Voltage', dataIndex: 'current_electrical_system.n_ph1_voltage', key: 'n_ph1_voltage', width: 120, render: (text, record) => renderNested(record, 'current_electrical_system.n_ph1_voltage') },
    { title: 'N-PH2 Voltage', dataIndex: 'current_electrical_system.n_ph2_voltage', key: 'n_ph2_voltage', width: 120, render: (text, record) => renderNested(record, 'current_electrical_system.n_ph2_voltage') },
    { title: 'N-PH3 Voltage', dataIndex: 'current_electrical_system.n_ph3_voltage', key: 'n_ph3_voltage', width: 120, render: (text, record) => renderNested(record, 'current_electrical_system.n_ph3_voltage') },
    { title: 'ENEO Meter Number', dataIndex: 'current_electrical_system.eneo_meter_number', key: 'eneo_meter_number', width: 150, render: (text, record) => renderNested(record, 'current_electrical_system.eneo_meter_number') },
    { title: 'ENEO SQ Check', dataIndex: 'current_electrical_system.eneo_sq_check', key: 'eneo_sq_check', width: 120, render: (text, record) => renderBoolean(renderNested(record, 'current_electrical_system.eneo_sq_check'), { 'OK': 'green', 'PROB': 'red', 'OK': 'green' }) },
    { title: 'Actual Index', dataIndex: 'current_electrical_system.actual_index', key: 'actual_index', width: 120, render: (text, record) => renderNested(record, 'current_electrical_system.actual_index') },
    { title: 'Previous Index', dataIndex: 'current_electrical_system.previous_index', key: 'previous_index', width: 120, render: (text, record) => renderNested(record, 'current_electrical_system.previous_index') },
    { title: 'Consumed KWA', dataIndex: 'current_electrical_system.consumed_kwa', key: 'consumed_kwa', width: 120, render: (text, record) => renderNested(record, 'current_electrical_system.consumed_kwa') },
    { title: 'Grid Comments', dataIndex: 'current_electrical_system.comments_on_grid', key: 'comments_on_grid', width: 200, render: (text, record) => renderNested(record, 'current_electrical_system.comments_on_grid') },
  ];

  // Fuel system columns (referencing current_fuel_system)
  const fuelColumns = [
    { title: 'Tank Type', dataIndex: 'current_fuel_system.tank_type', key: 'tank_type', width: 100, render: (text, record) => <Tag>{renderNested(record, 'current_fuel_system.tank_type') || 'N/A'}</Tag> },
    { title: 'Tank Capacity', dataIndex: 'current_fuel_system.tank_capacity_1', key: 'tank_capacity_1', width: 120, render: (text, record) => renderNested(record, 'current_fuel_system.tank_capacity_1') },
    { title: 'Length', dataIndex: 'current_fuel_system.tank_length', key: 'tank_length', width: 80, render: (text, record) => renderNested(record, 'current_fuel_system.tank_length') },
    { title: 'Width', dataIndex: 'current_fuel_system.tank_width', key: 'tank_width', width: 80, render: (text, record) => renderNested(record, 'current_fuel_system.tank_width') },
    { title: 'Height', dataIndex: 'current_fuel_system.tank_height', key: 'tank_height', width: 80, render: (text, record) => renderNested(record, 'current_fuel_system.tank_height') },
    { title: 'Tank Bottom', dataIndex: 'current_fuel_system.tank_bottom', key: 'tank_bottom', width: 100, render: (text, record) => renderNested(record, 'current_fuel_system.tank_bottom') },
    { title: 'Fuel SQ Check', dataIndex: 'current_fuel_system.fuel_sq_check', key: 'fuel_sq_check', width: 120, render: (text, record) => renderBoolean(renderNested(record, 'current_fuel_system.fuel_sq_check'), { 'OK': 'green', 'PROB': 'red', 'OK': 'green' }) },
    { title: 'Previous Quantity', dataIndex: 'current_fuel_system.previous_quantity', key: 'previous_quantity', width: 130, render: (text, record) => renderNested(record, 'current_fuel_system.previous_quantity') },
    { title: 'Height Found (cm)', dataIndex: 'current_fuel_system.height_found_cm', key: 'height_found_cm', width: 140, render: (text, record) => renderNested(record, 'current_fuel_system.height_found_cm') },
    { title: 'Fuel Height (cm)', dataIndex: 'current_fuel_system.fuel_height_found_cm', key: 'fuel_height_found_cm', width: 140, render: (text, record) => renderNested(record, 'current_fuel_system.fuel_height_found_cm') },
    { title: 'Fuel Qty Added', dataIndex: 'current_fuel_system.fuel_quantity_added', key: 'fuel_quantity_added', width: 130, render: (text, record) => renderNested(record, 'current_fuel_system.fuel_quantity_added') },
    { title: 'Fuel Qty Consumed', dataIndex: 'current_fuel_system.fuel_quantity_consumed', key: 'fuel_quantity_consumed', width: 150, render: (text, record) => renderNested(record, 'current_fuel_system.fuel_quantity_consumed') },
  ];

  // Generator columns (referencing current_generators array)
  const generatorColumns = [
    // Gen 1
    { title: 'Gen 1 Brand', dataIndex: 'gen1_brand', key: 'gen1_brand', width: 120, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'brand') },
    { title: 'Gen 1 Serial', dataIndex: 'gen1_serial_number', key: 'gen1_serial_number', width: 150, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'serial_number') },
    { title: 'G1 Maint. Cycle', dataIndex: 'gen1_maintenance_cycle', key: 'gen1_maintenance_cycle', width: 150, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'maintenance_cycle') },
    { title: 'Gen 1 KVA', dataIndex: 'gen1_kva', key: 'gen1_kva', width: 100, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'kva') },
    { title: 'G1 Actual Hours', dataIndex: 'gen1_actual_running_hours', key: 'gen1_actual_running_hours', width: 150, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'actual_running_hours') },
    { title: 'G1 Last Hours', dataIndex: 'gen1_last_running_hours', key: 'gen1_last_running_hours', width: 140, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'last_running_hours') },
    { title: 'G1 Run Hours', dataIndex: 'gen1_run_hours', key: 'gen1_run_hours', width: 120, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'run_hours') },
    { title: 'G1 CPH', dataIndex: 'gen1_cph', key: 'gen1_cph', width: 80, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'cph') },
    { title: 'G1 Load 1ph', dataIndex: 'gen1_load_1ph', key: 'gen1_load_1ph', width: 120, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'load_1ph') },
    { title: 'G1 Load 2ph', dataIndex: 'gen1_load_2ph', key: 'gen1_load_2ph', width: 120, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'load_2ph') },
    { title: 'G1 Load 3ph', dataIndex: 'gen1_load_3ph', key: 'gen1_load_3ph', width: 120, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'load_3ph') },
    { title: 'G1 DC Load', dataIndex: 'gen1_dc_load', key: 'gen1_dc_load', width: 100, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'dc_load') },
    { title: 'DG Age', dataIndex: 'current_generators[0].age', key: 'current_generators[0].age', width: 80, render: (text, record) => renderNestedArray(record, 'current_generators', 0, 'age') },
    
    <Divider type="vertical" />, // Separator for visual clarity

    // Gen 2
    { title: 'Gen 2 Brand', dataIndex: 'gen2_brand', key: 'gen2_brand', width: 120, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'brand') },
    { title: 'Gen 2 Serial', dataIndex: 'gen2_serial_number', key: 'gen2_serial_number', width: 150, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'serial_number') },
    { title: 'G2 Maint. Cycle', dataIndex: 'gen2_maintenance_cycle', key: 'gen2_maintenance_cycle', width: 150, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'maintenance_cycle') },
    { title: 'Gen 2 KVA', dataIndex: 'gen2_kva', key: 'gen2_kva', width: 100, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'kva') },
    { title: 'G2 Actual Hours', dataIndex: 'gen2_actual_running_hours', key: 'gen2_actual_running_hours', width: 150, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'actual_running_hours') },
    { title: 'G2 Last Hours', dataIndex: 'gen2_last_running_hours', key: 'gen2_last_running_hours', width: 140, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'last_running_hours') },
    { title: 'G2 Run Hours', dataIndex: 'gen2_run_hours', key: 'gen2_run_hours', width: 120, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'run_hours') },
    { title: 'G2 CPH', dataIndex: 'gen2_cph', key: 'gen2_cph', width: 80, render: (text, record) => renderNestedArray(record, 'current_generators', 1, 'cph') },
    
    <Divider type="vertical" />, // Separator for visual clarity

    // Aggregated Generator Info (top-level current_)
    { title: 'DG Age Check', dataIndex: 'current_dg_age_check', key: 'current_dg_age_check', width: 120, render: (text) => renderBoolean(text, { 'OK': 'green', 'PROB': 'red', 'OK': 'green' }) },
    { title: 'Hour Meter Check', dataIndex: 'current_hour_meter_check', key: 'current_hour_meter_check', width: 140, render: (text) => renderBoolean(text, { 'OK': 'green', 'PROB': 'red', 'OK': 'green' }) },
    { title: 'Total Run Hours (All Gens)', dataIndex: 'total_run_hours_all_gens', key: 'total_run_hours_all_gens', width: 180, render: (text, record) => renderNested(record, 'current_total_run_hours_all_gens') },
    { title: 'DG vs. Hours', dataIndex: 'dg_vs_hours', key: 'dg_vs_hours', width: 120, render: (text, record) => renderNested(record, 'current_dg_vs_hours') },
    { title: 'Grid Gen %', dataIndex: 'grid_gen_percent', key: 'grid_gen_percent', width: 100, render: (text, record) => (renderNested(record, 'current_grid_gen_percent') !== 'N/A' ? `${renderNested(record, 'current_grid_gen_percent')}%` : 'N/A') },
    { title: 'Automatization Status', dataIndex: 'current_automatization_status', key: 'automatization_status', width: 150, render: (text) => renderBoolean(text, { 'OK': 'green', 'NOK': 'red', 'OK': 'green' }) },
    { title: 'CH Next Vidange', dataIndex: 'current_ch_next_vidange', key: 'ch_next_vidange', width: 140, render: (text, record) => renderNested(record, 'current_ch_next_vidange') },
  ];

  // Maintenance columns (referencing last_parts_used)
  const maintenanceColumns = [
    { title: 'Belt', dataIndex: 'last_parts_used.belt', key: 'belt', width: 80, render: (text, record) => renderNested(record, 'last_parts_used.belt') },
    { title: 'Oil Filter', dataIndex: 'last_parts_used.oil_filter', key: 'oil_filter', width: 100, render: (text, record) => renderNested(record, 'last_parts_used.oil_filter') },
    { title: 'Fuel Filter', dataIndex: 'last_parts_used.fuel_filter', key: 'fuel_filter', width: 100, render: (text, record) => renderNested(record, 'last_parts_used.fuel_filter') },
    { title: 'Separ Filter', dataIndex: 'last_parts_used.separ_filter', key: 'separ_filter', width: 120, render: (text, record) => renderNested(record, 'last_parts_used.separ_filter') },
    { title: 'Air Filter', dataIndex: 'last_parts_used.air_filter', key: 'air_filter', width: 100, render: (text, record) => renderNested(record, 'last_parts_used.air_filter') },
    { title: 'Qty Oil Changed', dataIndex: 'last_parts_used.qty_oil_changed', key: 'qty_oil_changed', width: 140, render: (text, record) => renderNested(record, 'last_parts_used.qty_oil_changed') },
    { title: 'Qty Radiator Water', dataIndex: 'last_parts_used.qty_radiator_water', key: 'qty_radiator_water', width: 150, render: (text, record) => renderNested(record, 'last_parts_used.qty_radiator_water') },
    { title: 'Dirty Oil', dataIndex: 'last_parts_used.dirty_oil', key: 'dirty_oil', width: 100, render: (text, record) => renderNested(record, 'last_parts_used.dirty_oil') },
    { title: 'Total Parts Used', dataIndex: 'total_parts_used', key: 'total_parts_used', width: 140, render: (text) => text || 0 },
  ];

  // Issues columns (referencing last_issues_found and has_active_issues)
  const issuesColumns = [
    { title: 'Has Active Issues', dataIndex: 'has_active_issues', key: 'has_active_issues', width: 140, render: (text) => renderBoolean(text ? 'YES' : 'NO', { 'YES': 'red', 'NO': 'green' }) },
    { title: 'Issues Count', dataIndex: 'issues_count', key: 'issues_count', width: 120, render: (text) => text || 0 },
    { title: 'DG Issues', dataIndex: 'last_issues_found.dg_issues', key: 'dg_issues', width: 200, render: (text, record) => renderNested(record, 'last_issues_found.dg_issues') },
    { title: 'IPT/BB Issues', dataIndex: 'last_issues_found.ipt_bb_issues', key: 'ipt_bb_issues', width: 200, render: (text, record) => renderNested(record, 'last_issues_found.ipt_bb_issues') },
    { title: 'Aircon Issues', dataIndex: 'last_issues_found.aircon_issues', key: 'aircon_issues', width: 200, render: (text, record) => renderNested(record, 'last_issues_found.aircon_issues') },
    { title: 'Solar Issues', dataIndex: 'last_issues_found.solar_issues', key: 'solar_issues', width: 200, render: (text, record) => renderNested(record, 'last_issues_found.solar_issues') },
    { title: 'Other Issues', dataIndex: 'last_issues_found.other_issues', key: 'other_issues', width: 200, render: (text, record) => renderNested(record, 'last_issues_found.other_issues') },
    { title: 'Parts Replaced', dataIndex: 'last_issues_found.parts_replaced', key: 'parts_replaced', width: 200, render: (text, record) => renderNested(record, 'last_issues_found.parts_replaced') },
  ];

  // Power cabinet columns (referencing current_power_cabinets array)
  const powerCabColumns = [
    // Power Cabinet 1
    { title: 'PC1 Type', dataIndex: 'pc1_type', key: 'pc1_type', width: 140, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'type') },
    { title: 'PC1 Rectifier Type', dataIndex: 'pc1_rectifier_type', key: 'pc1_rectifier_type', width: 130, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'rectifier_type') },
    { title: 'PC1 Num Rectifiers', dataIndex: 'pc1_num_rectifiers', key: 'pc1_num_rectifiers', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'number_of_rectifiers') },
    { title: 'PC1 Rectifier Capacity', dataIndex: 'pc1_rectifier_capacity', key: 'pc1_rectifier_capacity', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'capacity_of_one_rectifier') },
    { title: 'PC1 Num Batteries', dataIndex: 'pc1_num_batteries', key: 'pc1_num_batteries', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'number_of_batteries') },
    { title: 'PC1 Battery Capacity', dataIndex: 'pc1_battery_capacity', key: 'pc1_battery_capacity', width: 140, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'battery_capacity_v_ah') },
    { title: 'PC1 Battery Autonomy (min)', dataIndex: 'pc1_battery_autonomy_minutes', key: 'pc1_battery_autonomy_minutes', width: 180, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'battery_autonomy_minutes') },
    { title: 'Battery Threshold (DG Start)', dataIndex: 'pc1_battery_threshold_start_dg', key: 'pc1_battery_threshold_start_dg', width: 200, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 0, 'battery_threshold_start_dg') },
    
    <Divider type="vertical" />,

    // Power Cabinet 2
    { title: 'PC2 Type', dataIndex: 'pc2_type', key: 'pc2_type', width: 140, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 1, 'type') },
    { title: 'PC2 Rectifier Type', dataIndex: 'pc2_rectifier_type', key: 'pc2_rectifier_type', width: 130, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 1, 'rectifier_type') },
    { title: 'PC2 Num Rectifiers', dataIndex: 'pc2_num_rectifiers', key: 'pc2_num_rectifiers', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 1, 'number_of_rectifiers') },
    { title: 'PC2 Rectifier Capacity', dataIndex: 'pc2_rectifier_capacity', key: 'pc2_rectifier_capacity', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 1, 'capacity_of_one_rectifier') },
    { title: 'PC2 Num Batteries', dataIndex: 'pc2_num_batteries', key: 'pc2_num_batteries', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 1, 'number_of_batteries') },
    { title: 'PC2 Battery Capacity', dataIndex: 'pc2_battery_capacity', key: 'pc2_battery_capacity', width: 140, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 1, 'battery_capacity_v_ah') },
    { title: 'PC2 Battery Autonomy (min)', dataIndex: 'pc2_battery_autonomy_minutes', key: 'pc2_battery_autonomy_minutes', width: 180, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 1, 'battery_autonomy_minutes') },

    <Divider type="vertical" />,

    // Power Cabinet 3
    { title: 'PC3 Type', dataIndex: 'pc3_type', key: 'pc3_type', width: 140, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 2, 'type') },
    { title: 'PC3 Rectifier Type', dataIndex: 'pc3_rectifier_type', key: 'pc3_rectifier_type', width: 130, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 2, 'rectifier_type') },
    { title: 'PC3 Num Rectifiers', dataIndex: 'pc3_num_rectifiers', key: 'pc3_num_rectifiers', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 2, 'number_of_rectifiers') },
    { title: 'PC3 Rectifier Capacity', dataIndex: 'pc3_rectifier_capacity', key: 'pc3_rectifier_capacity', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 2, 'capacity_of_one_rectifier') },
    { title: 'PC3 Num Batteries', dataIndex: 'pc3_num_batteries', key: 'pc3_num_batteries', width: 150, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 2, 'number_of_batteries') },
    { title: 'PC3 Battery Type', dataIndex: 'pc3_battery_type', key: 'pc3_battery_type', width: 140, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 2, 'battery_type') },
    { title: 'PC3 Battery Autonomy (min)', dataIndex: 'pc3_battery_autonomy_minutes', key: 'pc3_battery_autonomy_minutes', width: 180, render: (text, record) => renderNestedArray(record, 'current_power_cabinets', 2, 'battery_autonomy_minutes') },
  ];

  /**
   * Displays a modal with detailed information about records that were skipped or had errors during upload.
   * @param {string} title - The title for the modal.
   * @param {Array} records - The array of records to display.
   */
  const showUploadDetailsModal = (title, records) => {
    Modal.warning({
      title: title,
      width: 800,
      content: (
        <div style={{ maxHeight: '60vh', overflow: 'auto' }}>
          <p>Details for {records.length} records:</p>
          <Table
            columns={[
              { title: 'Excel Row #', dataIndex: 'row', key: 'row', width: 120 },
              { title: 'IHS ID SITE', dataIndex: 'ihsId', key: 'ihsId', render: (text) => text || 'MISSING' },
              { title: 'Error/Details', dataIndex: 'error', key: 'error', render: (text) => text || 'N/A' },
            ]}
            dataSource={records}
            size="small"
            pagination={{ pageSize: 10 }}
            scroll={{ y: 400 }}
          />
        </div>
      ),
      okText: 'I Understand',
    });
  };

  /**
   * Maps Excel column headers (as seen in the debug output) to the backend schema field names.
   * This is crucial for correctly structuring data before sending to the backend.
   * @param {string} excelHeader - The raw header string from the Excel file.
   * @returns {string|null} The corresponding backend schema field name, or null if no mapping.
   */
  const getBackendKeyFromExcelHeader = (excelHeader) => {
    const headerMap = {
      'REGION': 'Region',
      'STATE': 'State', 
      'Site ID IHS': 'IHS_ID_SITE', 
      'SITE ID': 'TENANT_ID', 
      'SITE NAME': 'Site_Name',
      'Priority': 'Sites_Priority', 
      'Indoor/Outdoor': 'Sites_Configuration_Outdoor_Indoor',
      'Site Topology': 'Sites_Power_Topology',
      'Funtional Topology': 'actual_power_topology', 
      'ACTUAL POWER TOPOLOGY': 'actual_power_topology', 
      'operator': 'operator',
      'Technician Name': 'Technician_Name', 
      'DATE CHECK': 'date_check', 
      
      // Visit-specific fields from Excel (these will go into the 'visitData' object in backend)
      '1st visit': 'ACTUAL DATE VISIT', 
      'PREVIOUS DATE VISIT': 'PREVIOUS DATE VISIT',
      'HOURS': 'HOURS',
      'TIME PASSED': 'HOURS', 
      'TYPE OF VISIT': 'TYPE OF VISIT',

      // Electrical System
      'EARTHING (OHM)': 'EARTHING (OHM)',
      'ENEO WORKING (YES/NO)': 'ENEO WORKING (YES/NO)',
      'Phase Type': 'Phase Type',
      'N-PH1 VOLTAGE': 'N-PH1 VOLTAGE',
      'N-PH2 VOLTAGE': 'N-PH2 VOLTAGE',
      'N-PH3 VOLTAGE': 'N-PH3 VOLTAGE',
      'ENEO METER NUMBER': 'ENEO METER NUMBER',
      'ENEO SQ CHECK': 'ENEO SQ CHECK',
      'Actual INDEX': 'Actual INDEX',
      'Previous INDEX': 'Previous INDEX',
      'Consumed KWA': 'Consumed KWA',
      'COMMENTS ON GRID': 'COMMENTS ON GRID',

      // Fuel System
      'Type de tank EXT/INT': 'Type de tank EXT/INT',
      'TANK CAPACITY 1': 'TANK CAPACITY 1',
      'LENGTH': 'LENGTH',
      'WIDTH': 'WIDTH',
      'HEIGHT': 'HEIGHT',
      'TANK BOTTOM': 'TANK BOTTOM',
      'FUEL SQ CHECK': 'FUEL SQ CHECK',
      'PREVIOUS QUANTITY': 'PREVIOUS QUANTITY',
      'HEIGHT FOUND in cm': 'HEIGHT FOUND in cm',
      'FUEL HEIGHT FOUND in cm': 'FUEL HEIGHT FOUND in cm',
      'FUEL QUANTITY ADDED': 'FUEL QUANTITY ADDED',
      'FUEL QUANTITY CONSUMED': 'FUEL QUANTITY CONSUMED',

      // Generators (G1 & G2)
      'GEN NUMBER': 'NUMBER OF GENERATORS', 
      'GEN 1 BRAND': 'GEN 1 BRAND',
      'Gen 1 Serial Number': 'Gen 1 Serial Number',
      'MAINTENANCE CYCLE G1': 'MAINTENANCE CYCLE G1',
      'GEN 1 KVA': 'GEN 1 KVA',
      'DG Age Check': 'DG Age Check',
      'DG Age': 'DG Age', // For G1
      'HOUR METER CHECK': 'HOUR METER CHECK',
      'ACTUAL RUNIING HOUR': 'ACTUAL RUNIING HOUR', 
      'LAST RUNNING HOUR': 'LAST RUNNING HOUR', 
      'RUN HOURS G1': 'RUN HOURS G1',
      'CPH 1': 'CPH 1',
      'load 1ph G1': 'load 1ph G1',
      'load 2ph G1': 'load 2ph G1',
      'load 3ph G2': 'load 3ph G2', 
      'DC Load': 'DC Load',

      'GEN 2 ENGINE Brand': 'GEN 2 ENGINE Brand', 
      'Gen 2 Serial Number': 'Gen 2 Serial Number', 
      'MAINT0ENANCE CYCLE G2': 'MAINT0ENANCE CYCLE G2',
      'GEN 2 KVA': 'GEN 2 KVA', 
      'DG AGE': 'DG AGE', 
      'ACTUAL RUNIING HOUR 2': 'ACTUAL RUNIING HOUR 2', 
      'LAST RUNNING HOUR 2': 'LAST RUNNING HOUR 2', 
      'RUN HOURS 2': 'RUN HOURS 2', 
      'CPH 2': 'CPH 2', 

      'TOTAL Run Hour G1 & G2': 'TOTAL Run Hour G1 & G2',
      'DG vs. Hours': 'DG vs. Hours',
      'GRID GEN %': 'GRID GEN %',
      'Automatization Statut': 'Automatization Statut',
      'CH Next Vidange': 'CH Next Vidange',

      // Parts Used
      'BELT': 'BELT',
      'OIL FILTER': 'OIL FILTER',
      'FUEL FILTER': 'FUEL FILTER',
      'SEPAR FILTER': 'SEPAR FILTER',
      'AIR FILTER': 'AIR FILTER',
      'QTY OF OIL CHANGED': 'QTY OF OIL CHANGED',
      'QTY OF Radiator Water': 'QTY OF Radiator Water',
      'Dirty Oil': 'Dirty Oil',

      // Issues
      'DG Issues': 'DG Issues',
      'IPT / BB Issues': 'IPT / BB Issues',
      'Issue of Aircon': 'Issue of Aircon',
      'Issue of Solar': 'Issue of Solar',
      'Any Other issue': 'Any Other issue',
      'Parts Replaced': 'Parts Replaced',

      // Power Cabinets (PC1, PC2, PC3)
      'POWER CAB 1 TYPE': 'POWER CAB 1 TYPE',
      'RECTIFIER TYPE': 'RECTIFIER TYPE', // For PC1
      'NUMBER OF RECTIFIERS': 'NUMBER OF RECTIFIERS', // For PC1
      'CAPACITY OF ONE RECTIFIER': 'CAPACITY OF ONE RECTIFIER', // For PC1
      'NUMBER OF NB BATERIES': 'NUMBER OF NB BATERIES', // For PC1
      'BATTERY CAPACITY(V/AH)': 'BATTERY CAPACITY(V/AH)', // For PC1
      'BATTERY AUTONOMY 1 (minute)': 'BATTERY AUTONOMY 1 (minute)',

      'POWER CAB 2 TYPE': 'POWER CAB 2 TYPE',
      'RECTIFIER TYPE 2': 'RECTIFIER TYPE 2', // For PC2
      'NUMBER OF RECTIFIERS 2': 'NUMBER OF RECTIFIERS 2', // For PC2
      'CAPACITY OF ONE RECTIFIER 2': 'CAPACITY OF ONE RECTIFIER 2', // For PC2
      'NUMBER OF NB BATERIES 2': 'NUMBER OF NB BATERIES 2', // For PC2
      'BATTERY CAPACITY(V/AH) 2': 'BATTERY CAPACITY(V/AH) 2', // For PC2
      'BATTERY AUTONOMY': 'BATTERY AUTONOMY', // For PC2

      'POWER CAB 3 TYPE': 'POWER CAB 3 TYPE',
      'RECTIFIER TYPE 3': 'RECTIFIER TYPE 3', // For PC3
      'NUMBER OF NB RECTIFIERS 3': 'NUMBER OF NB RECTIFIERS 3', // For PC3
      'CAPACITY OF ONE RECTIFIER 3': 'CAPACITY OF ONE RECTIFIER 3', // For PC3
      'NUMBER OF BATERIES / Nbre': 'NUMBER OF BATERIES / Nbre', // For PC3
      'BAERY YPE (V/AH)': 'BAERY YPE (V/AH)', // For PC3 (typo: BAERY)
      'BATERY AUTONOMY 2': 'BATERY AUTONOMY 2', // For PC3 (typo: BATERY)

      'Battery Threshold to start the DG': 'Battery Threshold to start the DG',
      'Alarm cable status': 'Alarm cable status', // New field added to backend Site schema manually
      'COMMENTS / COMMENTAIRES (eg. CompTeurs HS, GE change, mobile gen deploymenT, ThefT, leakage, any anomaly, change on Topology, change of number of TenanTs, Cleaning quality service, SecuriTy guard disponibility, eT0c... )': 'COMMENTS / COMMENTAIRES',
    };

    // Normalize Excel header to match the keys in the map
    const normalizedHeader = excelHeader.trim().replace(/\s\s+/g, ' ');
    return headerMap[normalizedHeader] || null;
  };

  /**
   * Transforms raw JSON data from Excel (with Excel headers as keys) into
   * a format that matches the backend's expected structure for the
   * createOrUpdateFromComprehensiveData static method.
   * @param {Array<Object>} rawJsonData - Array of objects where keys are raw Excel headers.
   * @returns {Array<Object>} Transformed array of objects.
   */
  const transformAndMapExcelData = (rawJsonData) => {
    return rawJsonData.map(item => {
      const transformedItem = {};
      for (const excelHeader in item) {
        if (Object.prototype.hasOwnProperty.call(item, excelHeader)) {
          const backendKey = getBackendKeyFromExcelHeader(excelHeader);
          if (backendKey) {
            let value = item[excelHeader];
            
            // Handle date conversion from Excel serial number if needed
            if (['ACTUAL DATE VISIT', 'PREVIOUS DATE VISIT', 'DATE CHECK'].includes(backendKey) && typeof value === 'number') {
                value = excelSerialDateToJSDate(value);
            }

            transformedItem[backendKey] = value;
          }
        }
      }
      return transformedItem;
    });
  };

  /**
   * Handles the file upload process: reads Excel, sends data to backend, and processes response.
   * @param {object} info - Upload information object from Ant Design.
   */
  const handleUpload = async (info) => {
    const { file } = info;
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        setUploading(true);
        setUploadErrors([]); // Clear previous upload errors

        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

        // Convert sheet to an array of arrays first to find the header row
        const rawJsonDataForHeaderDetection = XLSX.utils.sheet_to_json(firstSheet, {
          header: 1, // Get data as array of arrays
          defval: null,
          blankrows: false,
        });

        if (rawJsonDataForHeaderDetection.length < 1) {
          message.error('Excel file is empty.');
          setUploading(false);
          return;
        }

        let headerRowIndex = -1;
        const headerSearchDepth = Math.min(15, rawJsonDataForHeaderDetection.length); // Search first 15 rows for headers
        // Crucial headers to identify the *correct* header row (index 2 from your debug output)
        const coreHeadersToIdentifyDataRow = [
          'Site ID IHS',
          'SITE NAME',
          'DG KVA',
          'DG BRAND'
        ]; 

        // Find the header row by looking for key identifiers
        for (let i = 0; i < headerSearchDepth; i++) {
          const row = rawJsonDataForHeaderDetection[i];
          if (row && coreHeadersToIdentifyDataRow.every(id => 
            row.some(cell => String(cell || '').trim().toLowerCase() === id.toLowerCase())
          )) {
            headerRowIndex = i;
            break;
          }
        }

        if (headerRowIndex === -1) {
          message.error(
            "Could not identify header row. Please ensure your Excel file has the correct headers and format.",
            10
          );
          console.log('File contents (first 15 rows for debug):', rawJsonDataForHeaderDetection.slice(0, 15));
          setUploading(false);
          return;
        }

        // Now, parse the data to JSON objects using the identified header row
        // `range` option ensures we start parsing from the correct header row
        const jsonDataWithExcelHeaders = XLSX.utils.sheet_to_json(firstSheet, {
          range: headerRowIndex, 
          defval: null,
          raw: false, // Attempt to parse dates and numbers naturally
        });

        if (jsonDataWithExcelHeaders.length === 0) {
          message.error("No valid data rows found after the identified header row.");
          setUploading(false);
          return;
        }

        // Transform and map the data to match backend's expected field names
        const transformedData = transformAndMapExcelData(jsonDataWithExcelHeaders);

        // Log sample data to verify correct parsing before sending
        console.log('Sample parsed data (first object, after frontend mapping):', transformedData[0]);
        console.log('Keys in first object (after frontend mapping):', Object.keys(transformedData[0]));

        // Send the entire transformed JSON array to the backend
        const response = await axios.post('http://localhost:5000/api/sites/upload', transformedData, {
          headers: { 'Content-Type': 'application/json' },
        });

        const result = response.data; // Backend sends success: true/false and summary
        setUploadErrors(result.summary?.errors || []); // Store errors from backend

        if (result.success) {
          message.success({
            content: (
              <span>
                Upload successful! Processed {result.summary.totalProcessed} records. Sites Created: {result.summary.sitesCreated}, Sites Updated: {result.summary.sitesUpdated}, Visits Added: {result.summary.visitRecordsAdded}.
                {result.summary.errors && result.summary.errors.length > 0 && (
                  <Button type="link" onClick={() => showUploadDetailsModal('Upload Errors', result.summary.errors)} style={{ padding: 0, height: 'auto', marginLeft: 8 }}>
                    ({result.summary.errors.length} errors/skipped records)
                  </Button>
                )}
                {result.summary.warnings && result.summary.warnings.length > 0 && (
                  <Button type="link" onClick={() => showUploadDetailsModal('Upload Warnings', result.summary.warnings)} style={{ padding: 0, height: 'auto', marginLeft: 8, color: 'orange' }}>
                    ({result.summary.warnings.length} warnings)
                  </Button>
                )}
              </span>
            ),
            duration: 8,
          });
          fetchSiteData(); // Refresh table data after successful upload
        } else {
          message.error(
            <span>
              Upload failed: {result.message || result.error || 'Server error.'}
              {result.summary?.errors && result.summary.errors.length > 0 && (
                <Button type="link" onClick={() => showUploadDetailsModal('Upload Errors', result.summary.errors)} style={{ padding: 0, height: 'auto', marginLeft: 8 }}>
                  View details
                </Button>
              )}
            </span>,
            8
          );
        }
      } catch (error) {
        console.error('Upload error:', error);
        setUploadErrors(error.response?.data?.summary?.errors || [{ error: error.message, ihsId: 'N/A', row: 'N/A' }]);
        message.error(error.response?.data?.error || 'Error processing file. Please check file format and server logs.');
      } finally {
        setUploading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  /**
   * Validation function for Ant Design Upload component.
   * @param {File} file - The file to be uploaded.
   * @returns {boolean} True if the file is valid, false otherwise.
   */
  const beforeUpload = (file) => {
    const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.type === 'application/vnd.ms-excel';
    if (!isExcel) {
      message.error('You can only upload Excel files (.xlsx, .xls)!');
      return false;
    }
    
    const isLt10M = file.size / 1024 / 1024 < 10;
    if (!isLt10M) {
      message.error('File must be smaller than 10MB!');
      return false;
    }
    
    return true;
  };


  return (
    <Card
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Site Data Management</span>
          <Button icon={<ReloadOutlined />} onClick={fetchSiteData} loading={loading}>
            Refresh Data
          </Button>
        </div>
      }
      style={{ marginTop: 16 }}
      extra={
        <Space wrap>
          <Input
            placeholder="Search all fields..."
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            mode="multiple"
            placeholder="Filter by Region"
            style={{ width: 200 }}
            value={selectedRegions}
            onChange={setSelectedRegions}
            allowClear
            maxTagCount="responsive"
          >
            {uniqueRegions.map(region => (
              <Option key={region} value={region}>{region}</Option>
            ))}
          </Select>
          <Select
            mode="multiple"
            placeholder="Filter by Site Type"
            style={{ width: 200 }}
            value={selectedSiteTypes}
            onChange={setSelectedSiteTypes}
            allowClear
            maxTagCount="responsive"
          >
            {uniqueSiteTypes.map(type => (
              <Option key={type} value={type}>{type}</Option>
            ))}
          </Select>
          <Select
            mode="multiple"
            placeholder="Filter by Priority"
            style={{ width: 180 }}
            value={selectedPriorities}
            onChange={setSelectedPriorities}
            allowClear
            maxTagCount="responsive"
          >
            {uniquePriorities.map(priority => (
              <Option key={priority} value={priority}>{priority}</Option>
            ))}
          </Select>
          {/* <Select
            mode="multiple"
            placeholder="Filter by Configuration"
            style={{ width: 200 }}
            value={selectedConfigurations}
            onChange={setSelectedConfigurations}
            allowClear
            maxTagCount="responsive"
          >
            {uniqueConfigurations.map(config => (
              <Option key={config} value={config}>{config}</Option>
            ))}
          </Select> */}
          <Button 
            icon={<FilterOutlined />} 
            onClick={clearAllFilters}
            disabled={!searchText && selectedRegions.length === 0 && selectedSiteTypes.length === 0 && selectedPriorities.length === 0 && selectedConfigurations.length === 0}
          >
            Clear Filters
          </Button>
          <Upload
            accept=".xlsx,.xls"
            beforeUpload={beforeUpload}
            customRequest={handleUpload} // Use customRequest to handle file reading and API call
            showUploadList={false} // Don't show Ant Design's default upload list
            disabled={uploading || loading}
          >
            <Button icon={<UploadOutlined />} loading={uploading} type="primary">
              Upload Excel
            </Button>
          </Upload>
        </Space>
      }
    >
      <div style={{ marginBottom: 16 }}>
        <Alert
          message="Enhanced File Requirements"
          description={
            <ul>
              <li>Must be an Excel file (.xlsx, .xls) with site visit and maintenance data.</li>
              <li>Should contain key headers like 'IHS ID SITE', 'Site Name', 'ACTUAL DATE VISIT'.</li>
              <li>Each site must have a unique 'IHS ID SITE' value for data matching.</li>
              <li>Supports multiple generators, batteries, and rectifiers per site.</li>
              <li>Files with multiple header rows or metadata are supported (will auto-detect header row).</li>
              <li>Maximum file size: 10MB.</li>
            </ul>
          }
          type="info"
          showIcon
        />
        
        {(searchText || selectedRegions.length > 0 || selectedSiteTypes.length > 0 || selectedPriorities.length > 0 || selectedConfigurations.length > 0) && (
          <Alert
            message={`Showing ${filteredData.length} of ${data.length} records`}
            description={
              <div>
                {searchText && <Tag color="blue">Search: {searchText}</Tag>}
                {selectedRegions.length > 0 && <Tag color="green">Regions: {selectedRegions.length}</Tag>}
                {selectedSiteTypes.length > 0 && <Tag color="orange">Site Types: {selectedSiteTypes.length}</Tag>}
                {selectedPriorities.length > 0 && <Tag color="red">Priorities: {selectedPriorities.length}</Tag>}
                {selectedConfigurations.length > 0 && <Tag color="purple">Configurations: {selectedConfigurations.length}</Tag>}
              </div>
            }
            type="success"
            showIcon
            style={{ marginTop: 8 }}
          />
        )}
      </div>

      <Spin spinning={loading || uploading} tip={uploading ? "Processing enhanced site data..." : "Loading site data..."}>
        <Tabs defaultActiveKey="basic" type="card">
          <TabPane tab="Basic Info" key="basic">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={basicColumns}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                  showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} items`,
                }}
                bordered
                sticky
                locale={{
                  emptyText: loading ? 'Loading data...' : 'No site data available.'
                }}
              />
            </div>
          </TabPane>

          <TabPane tab="Site Visits" key="visits">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={[...basicColumns.slice(0, 5), ...visitColumns]}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                bordered
                sticky
                locale={{ emptyText: loading ? 'Loading data...' : 'No site data available.' }}
              />
            </div>
          </TabPane>

          <TabPane tab="Power System" key="power">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={[...basicColumns.slice(0, 5), ...powerColumns]}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                bordered
                sticky
                locale={{ emptyText: loading ? 'Loading data...' : 'No site data available.' }}
              />
            </div>
          </TabPane>

          <TabPane tab="Fuel System" key="fuel">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={[...basicColumns.slice(0, 5), ...fuelColumns]}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                bordered
                sticky
                locale={{ emptyText: loading ? 'Loading data...' : 'No site data available.' }}
              />
            </div>
          </TabPane>

          <TabPane tab="Generators" key="generators">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={[...basicColumns.slice(0, 5), ...generatorColumns]}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                bordered
                sticky
                locale={{ emptyText: loading ? 'Loading data...' : 'No site data available.' }}
              />
            </div>
          </TabPane>

          <TabPane tab="Maintenance" key="maintenance">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={[...basicColumns.slice(0, 5), ...maintenanceColumns]}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                bordered
                sticky
                locale={{ emptyText: loading ? 'Loading data...' : 'No site data available.' }}
              />
            </div>
          </TabPane>

          <TabPane tab="Issues" key="issues">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={[...basicColumns.slice(0, 5), ...issuesColumns]}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                bordered
                sticky
                locale={{ emptyText: loading ? 'Loading data...' : 'No site data available.' }}
              />
            </div>
          </TabPane>

          <TabPane tab="Power Cabinets" key="powercabs">
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <Table
                columns={[...basicColumns.slice(0, 5), ...powerCabColumns]}
                dataSource={filteredData}
                scroll={{ x: 'max-content', y: 500 }}
                size="small"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                bordered
                sticky
                locale={{ emptyText: loading ? 'Loading data...' : 'No site data available.' }}
              />
            </div>
          </TabPane>
        </Tabs>

        <div style={{ marginTop: 16, textAlign: 'center', fontWeight: 'bold' }}>
          Total: {filteredData.length} records
          {filteredData.length !== data.length && (
            <span style={{ color: '#1890ff', marginLeft: 8 }}>
              (filtered from {data.length} total records)
            </span>
          )}
        </div>
      </Spin>
    </Card>
  );
};

export default ExcelUpload;