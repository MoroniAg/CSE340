import db from './db.js';

const getProjects = async () => {
    const result = await db.query(`
        select distinct sp.title, sp.description, sp."location", sp.project_date, ca.category_name, org.name as "Organization Name"  from project_categories pc 
join service_projects sp on pc.project_id=sp.project_id 
join categories ca on pc.category_id = ca.category_id
join organization org on org.organization_id = sp.organization_id

    `);

    return result.rows;
};

const getUpcomingProjects = async (numberOfProjects) => {
    const query = `
        SELECT
            sp.project_id,
            sp.title,
            sp.description,
            sp.project_date AS date,
            sp.location,
            sp.organization_id,
            org.name AS organization_name
        FROM service_projects sp
        JOIN organization org ON org.organization_id = sp.organization_id
        WHERE sp.project_date >= CURRENT_DATE
        ORDER BY sp.project_date ASC, sp.project_id ASC
        LIMIT $1;
    `;

    const result = await db.query(query, [numberOfProjects]);
    return result.rows;
};

const getProjectDetails = async (id) => {
    const query = `
        SELECT
            sp.project_id,
            sp.title,
            sp.description,
            sp.project_date AS date,
            sp.location,
            sp.organization_id,
            org.name AS organization_name
        FROM service_projects sp
        JOIN organization org ON org.organization_id = sp.organization_id
        WHERE sp.project_id = $1;
    `;

    const result = await db.query(query, [id]);
    return result.rows.length > 0 ? result.rows[0] : null;
};


const getProjectsByOrganizationId = async (organizationId) => {
    const query = `
        SELECT
          project_id,
          organization_id,
          title,
          description,
          location,
          project_date
        FROM service_projects
        WHERE organization_id = $1
        ORDER BY project_date;
      `;

    const queryParams = [organizationId];
    const result = await db.query(query, queryParams);

    return result.rows;
};

const createProject = async (title, description, location, date, organizationId) => {
    const query = `
      INSERT INTO service_projects (title, description, location, project_date, organization_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING project_id;
    `;

    const queryParams = [title, description, location, date, organizationId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to create project');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new project with ID:', result.rows[0].project_id);
    }

    return result.rows[0].project_id;
}

const addProjectVolunteer = async (projectId, userId) => {
    const query = `
        INSERT INTO project_volunteers (project_id, user_id)
        VALUES ($1, $2)
        ON CONFLICT (project_id, user_id) DO NOTHING
        RETURNING project_id;
    `;

    const result = await db.query(query, [projectId, userId]);
    return result.rows.length > 0;
};

const removeProjectVolunteer = async (projectId, userId) => {
    const query = `
        DELETE FROM project_volunteers
        WHERE project_id = $1 AND user_id = $2
        RETURNING project_id;
    `;

    const result = await db.query(query, [projectId, userId]);
    return result.rows.length > 0;
};

const isProjectVolunteer = async (projectId, userId) => {
    const query = `
        SELECT 1
        FROM project_volunteers
        WHERE project_id = $1 AND user_id = $2;
    `;

    const result = await db.query(query, [projectId, userId]);
    return result.rows.length > 0;
};

const getProjectsByVolunteerUserId = async (userId) => {
    const query = `
        SELECT
            sp.project_id,
            sp.title,
            sp.description,
            sp.project_date AS date,
            sp.location,
            sp.organization_id,
            org.name AS organization_name
        FROM project_volunteers pv
        JOIN service_projects sp ON sp.project_id = pv.project_id
        JOIN organization org ON org.organization_id = sp.organization_id
        WHERE pv.user_id = $1
        ORDER BY sp.project_date ASC, sp.project_id ASC;
    `;

    const result = await db.query(query, [userId]);
    return result.rows;
};

const updateProject = async (projectId, title, description, location, project_date, organizationId) => {
    const query = `
        UPDATE service_projects
        SET title = $1, description = $2, location = $3, project_date = $4, organization_id = $5
        WHERE project_id = $6
        RETURNING project_id;
    `;

    const queryParams = [title, description, location, project_date, organizationId, projectId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Project not found');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Updated project with ID:', projectId);
    }

    return result.rows[0].project_id;
};

export {
    getProjects,
    getUpcomingProjects,
    getProjectDetails,
    getProjectsByOrganizationId,
    createProject,
    updateProject,
    addProjectVolunteer,
    removeProjectVolunteer,
    isProjectVolunteer,
    getProjectsByVolunteerUserId
};