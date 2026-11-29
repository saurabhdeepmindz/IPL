// @file          Jenkinsfile
// @module        Pipeline
//
// @description
// Build and security pipeline of the AMS source repository (back end and front end). In plain words: install exactly what the lock files say, check, test, build, list the components of the release, audit the dependencies, scan for secrets and for weak code, build the image, and read the branch rules of the repository. It is the only place that builds the image (SC-A08-01).
//
// @author        Deepmindz AMS team
// @version       0.1.0
// @since         2026-11-30
//
// @story         US-SEC01-017
// @subtask       ST-SEC01-017-IN-02, ST-SEC01-017-IN-03, ST-SEC01-017-IN-04
// @lld           LLD-EPIC-SEC-01 v0.10 §6.20
// @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
// @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/Jenkinsfile
// @lld-synced    v0.10
// @owasp A06 AC-SEC-PLT-48  (SC-A06-03)
// @owasp A06 AC-SEC-PLT-49  (SC-A06-04)
// @owasp A06 AC-SEC-PLT-50  (SC-A06-05)
// @owasp A08 AC-SEC-PLT-32  (SC-A08-01)
// @status        built (written 30 Nov 2026; not yet run on a Jenkins server)
//
// Needs on the Jenkins server: the Docker pipeline plugin, runners with the label `docker`, and the credential `github-readonly-token` (a read-only token that can read the branch rules). The release number is the parameter RELEASE.
// No deployment stage exists yet: the AWS set-up is not built (TBD-SEC01-04). Publishing the image to the registry is added when it is.

pipeline {
    agent none

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '30'))
    }

    parameters {
        string(name: 'RELEASE', defaultValue: 'unreleased', description: 'Release number for the component list and the image tag, for example R26')
    }

    stages {
        stage('lockedInstall') {
            agent { docker { image 'node:22' } }
            steps {
                dir('backend') { sh 'npm ci' }
                dir('frontend') { sh 'npm ci' }
            }
        }

        stage('staticChecks') {
            agent { docker { image 'node:22' } }
            steps {
                dir('backend') {
                    sh 'npx tsc --noEmit -p tsconfig.json'
                    sh 'npm run lint'
                }
                dir('frontend') {
                    sh 'npx tsc --noEmit -p .'
                    sh 'npm run lint'
                }
            }
        }

        stage('unitTests') {
            agent { docker { image 'node:22' } }
            steps {
                dir('backend') { sh 'npm test' }
                dir('frontend') { sh 'npx vitest run --project unit' }
            }
        }

        stage('build') {
            agent { docker { image 'node:22' } }
            steps {
                dir('backend') { sh 'npm run build:all' }
                dir('frontend') { sh 'npx next build' }
            }
        }

        stage('componentList') {
            agent { docker { image 'node:22' } }
            steps {
                dir('backend') {
                    sh "node scripts/make-component-list.js --release ${params.RELEASE}"
                    archiveArtifacts artifacts: 'component-lists/*.cdx.json', fingerprint: true
                }
            }
        }

        stage('dependencyAudit') {
            agent { docker { image 'node:22' } }
            steps {
                dir('backend') { sh 'node scripts/check-dependency-audit.js' }
                dir('frontend') { sh 'node ../backend/scripts/check-dependency-audit.js' }
            }
        }

        stage('secretsScan') {
            agent { docker { image 'zricethezav/gitleaks:latest'; args '--entrypoint=' } }
            steps {
                sh 'gitleaks detect --source . --no-banner --redact'
            }
        }

        stage('staticAnalysis') {
            agent { docker { image 'semgrep/semgrep:latest'; args '--entrypoint=' } }
            steps {
                sh 'semgrep scan --config auto --config backend/tools/semgrep --severity ERROR --error --metrics=off backend/apps backend/libs backend/config backend/dockerfile frontend/src'
            }
        }

        stage('imageBuild') {
            agent { label 'docker' }
            steps {
                sh "docker build -t ipl-ams-api:${params.RELEASE} backend"
            }
        }

        stage('repositoryRules') {
            agent { docker { image 'python:3.12' } }
            steps {
                withCredentials([string(credentialsId: 'github-readonly-token', variable: 'GITHUB_TOKEN')]) {
                    sh 'pip install --quiet pytest requests'
                    sh 'GITHUB_REPOSITORY=saurabhdeepmindz/IPL python -m pytest backend/tests/config/test_protected_build.py -q'
                }
            }
        }
    }

    post {
        failure { echo 'The pipeline failed: read the first red stage; a security stage that fails is a finding (S1 or S2 stops the release).' }
    }
}
