import { getProjectDetails, getUpcomingProjects, createProject, updateProject, addProjectVolunteer, removeProjectVolunteer, isProjectVolunteer } from '../models/projects.js';
import { getCategoriesByProjectId, getCategoriesByServiceProjectId } from '../models/categories.js';
import { body, validationResult } from 'express-validator';
import { getAllOrganizations } from '../models/organizations.js';

const NUMBER_OF_UPCOMING_PROJECTS = 5;

const projectValidation = [
    body('title')
        .trim()
        .notEmpty().withMessage('Title is required')
        .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
    body('description')
        .trim()
        .notEmpty().withMessage('Description is required')
        .isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters'),
    body('location')
        .trim()
        .notEmpty().withMessage('Location is required')
        .isLength({ max: 200 }).withMessage('Location must be less than 200 characters'),
    body('date')
        .notEmpty().withMessage('Date is required')
        .isISO8601().withMessage('Date must be a valid date format'),
    body('organizationId')
        .notEmpty().withMessage('Organization is required')
        .isInt().withMessage('Organization must be a valid integer')
]

const showProjectsPage = async (req, res) => {
    const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS);
    const title = 'Upcoming Service Projects';

    res.render('projects', { title, projects });
};

const showProjectDetailsPage = async (req, res, next) => {
    const project = await getProjectDetails(req.params.id);

    if (!project) {
        const error = new Error('Service project not found');
        error.status = 404;
        return next(error);
    }

    const categories = await getCategoriesByServiceProjectId(req.params.id);
    const volunteering = req.session.user
        ? await isProjectVolunteer(req.params.id, req.session.user.user_id)
        : false;
    res.render('project', { title: project.title, project, categories, volunteering });
};

const processAddProjectVolunteer = async (req, res) => {
    try {
        await addProjectVolunteer(req.params.id, req.session.user.user_id);
        req.flash('success', 'You are now volunteering for this project!');
    } catch (error) {
        console.error('Error adding project volunteer:', error);
        req.flash('error', 'There was an error signing you up for the project.');
    }
    res.redirect(`/project/${req.params.id}`);
};

const processRemoveProjectVolunteer = async (req, res) => {
    try {
        await removeProjectVolunteer(req.params.id, req.session.user.user_id);
        req.flash('success', 'You are no longer volunteering for this project.');
    } catch (error) {
        console.error('Error removing project volunteer:', error);
        req.flash('error', 'There was an error removing you from the project.');
    }

    const redirectTo = req.get('referer')?.includes('/dashboard') ? '/dashboard' : `/project/${req.params.id}`;
    res.redirect(redirectTo);
};

const showNewProjectForm = async (req, res) => {
    const organizations = await getAllOrganizations();
    const title = 'Add New Service Project';

    res.render('new-project', { title, organizations });
}

const processNewProjectForm = async (req, res) => {
    // Extract form data from req.body
    const { title, description, location, date, organizationId } = req.body;

    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        // Loop through validation errors and flash them
        errors.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        // Redirect back to the new project form
        return res.redirect('/new-project');
    }

    try {
        // Create the new project in the database
        const newProjectId = await createProject(title, description, location, date, organizationId);

        req.flash('success', 'New service project created successfully!');
        res.redirect(`/project/${newProjectId}`);
    } catch (error) {
        console.error('Error creating new project:', error);
        req.flash('error', 'There was an error creating the service project.');
        res.redirect('/new-project');
    }
}

const showEditProjectForm = async (req, res, next) => {
    const project = await getProjectDetails(req.params.id);

    if (!project) {
        const error = new Error('Service project not found');
        error.status = 404;
        return next(error);
    }

    const organizationDetails = await getAllOrganizations();
    res.render('edit-project', { title: project.title, project, organizationDetails });

};

const processEditProjectForm = async (req, res) => {
    const { title, description, location, date, organizationId } = req.body
    const results = validationResult(req);
    if (!results.isEmpty()) {
        // Validation failed - loop through errors
        results.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        // Redirect back to the edit project form
        return res.redirect('/edit-project/' + req.params.id);
    }

    try {
        // Update the project in the database
        const newProjectId = await updateProject(req.params.id, title, description, location, date, organizationId);
        req.flash('success', 'Project updated successfully!');
        res.redirect(`/project/${newProjectId}`);
    } catch (error) {
        console.error('Error updating project:', error);
        req.flash('error', 'There was an error updating the service project.');
        res.redirect('/edit-project/' + req.params.id);
    }
};

export {
    showProjectsPage,
    showProjectDetailsPage,
    showNewProjectForm,
    processNewProjectForm,
    projectValidation,
    updateProject,
    showEditProjectForm,
    processEditProjectForm,
    processAddProjectVolunteer,
    processRemoveProjectVolunteer
};