import * as pulumi from '@pulumi/pulumi';
import * as aws from '@pulumi/aws';

const cfg = new pulumi.Config();
const enabled = cfg.getBoolean('enableProvisioning') ?? false;
const approved = cfg.getBoolean('teamContractApproved') ?? false;
const region = new pulumi.Config('aws').get('region');
let apiServiceName: pulumi.Output<string> | undefined;

// Fail closed rather than returning an empty resource graph that could delete an existing stack.
if (!enabled) throw new Error('Provisioning disabled: preparation only');
if (enabled) {
  if (!approved || region !== 'ap-northeast-2') throw new Error('Approved team contract and Seoul region required');
  const image=cfg.require('apiImage');
  if (!/^\d{12}\.dkr\.ecr\.ap-northeast-2\.amazonaws\.com\/[a-z0-9._/-]+@sha256:[a-f0-9]{64}$/.test(image)) {
    throw new Error('Use an approved immutable ECR image digest');
  }
  const subnets=cfg.requireObject<string[]>('privateSubnetIds');
  if (subnets.length !== 2 || new Set(subnets).size !== 2) throw new Error('Two approved private subnets in distinct AZs required');
  const cluster=cfg.require('clusterArn');
  const executionRoleArn=cfg.require('executionRoleArn');
  const taskRoleArn=cfg.require('taskRoleArn');
  const securityGroup=cfg.require('apiSecurityGroupId');
  const targetGroupArn=cfg.require('targetGroupArn');
  const dbSecretArn=cfg.require('databaseUrlSecretArn');
  const logGroup=cfg.require('logGroupName');
  const task=new aws.ecs.TaskDefinition('nori-api-task',{
    family:'nori-api',requiresCompatibilities:['FARGATE'],networkMode:'awsvpc',
    cpu:'256',memory:'512',executionRoleArn,taskRoleArn,
    runtimePlatform:{operatingSystemFamily:'LINUX',cpuArchitecture:'X86_64'},
    containerDefinitions:JSON.stringify([{
      name:'api',image,essential:true,portMappings:[{containerPort:4100,protocol:'tcp'}],
      environment:[{name:'PORT',value:'4100'},{name:'NORI_LISTEN_HOST',value:'0.0.0.0'},{name:'NORI_RUNTIME_MODE',value:'team-deployment'},{name:'NORI_TEAM_CONTRACT_APPROVED',value:'yes'},{name:'NODE_EXTRA_CA_CERTS',value:'/app/certs/rds-ca.pem'}],
      secrets:[{name:'DATABASE_URL',valueFrom:dbSecretArn}],
      logConfiguration:{logDriver:'awslogs',options:{'awslogs-group':logGroup,'awslogs-region':'ap-northeast-2','awslogs-stream-prefix':'api'}},
      healthCheck:{command:['CMD-SHELL','node -e "fetch(\'http://127.0.0.1:4100/health\').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"'],interval:30,timeout:5,retries:3,startPeriod:30},
    }]),
  });
  const service=new aws.ecs.Service('nori-api-service',{
    cluster,taskDefinition:task.arn,desiredCount:2,launchType:'FARGATE',
    networkConfiguration:{subnets,securityGroups:[securityGroup],assignPublicIp:false},
    loadBalancers:[{targetGroupArn,containerName:'api',containerPort:4100}],
    deploymentCircuitBreaker:{enable:true,rollback:true},
    deploymentMinimumHealthyPercent:100,deploymentMaximumPercent:200,
    healthCheckGracePeriodSeconds:45,
    availabilityZoneRebalancing:'ENABLED',
  });
  apiServiceName=service.name;
}
export const provisioningEnabled=enabled;
export const serviceName=apiServiceName;
